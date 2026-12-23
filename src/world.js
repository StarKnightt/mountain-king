// Builds everything that stands in the valley, in order.
import * as THREE from 'three/webgpu';
import { uniform, vec3 } from 'three/tsl';
import { config } from './config.js';
import { createNoiseTextures } from './lib/noise-textures.js';
import { makeCloudNoise } from './world/cloudnoise.js';
import { Sky } from './world/sky.js';
import { ENV, SUN } from './world/env.js';
import { Land } from './world/land.js';
import { Marks } from './world/marks.js';
import { Meadow } from './world/meadow.js';
import { Rubble, buildRuins, scatterBoulders } from './world/rubble.js';
import { River } from './world/river.js';
import { growth, riverX } from './world/ground.js';
import { createTrees, scatterTrees } from './lib/trees.js';
import { Crust } from './giant/crust.js';
import { Growth, Eyes } from './giant/growth.js';
import { Hero } from './hero/hero.js';
import { createLighting } from './world/lighting.js';
import { makeRockTexture } from './core/rocktex.js';
import { sculpt } from './sdf/build.js';
import { SOLIDS, SOCKETS, BONES, STYLE, BOX, HEART, SWORD, EYES } from './giant/body.js';
import { Skin, stoneMaterial } from './giant/stone.js';
import { KingPose, REST } from './giant/pose.js';
import { CLIPS } from './giant/clips.js';
import { Fight } from './fight/fight.js';

const ONE = new THREE.Vector3(1, 1, 1), V0 = new THREE.Vector3();

/** Every stone of him follows one bone and keeps its shape. What has to give is the seam between two stones, and behind it lies the core. */
function eachStoneWhole({ geometry, plateW }, nb) {
  const n = plateW.length / nb, best = new Uint8Array(n); for (let p = 0; p < n; p++) { let b = 0; for (let j = 1; j < nb; j++) if (plateW[p * nb + j] > plateW[p * nb + b]) b = j; best[p] = b; for (let j = 0; j < nb; j++) plateW[p * nb + j] = j === b ? 1 : 0; }
  const B = geometry.getAttribute('aBone').array, W = geometry.getAttribute('aWeight').array, I = geometry.getAttribute('aInfo').array, full = geometry.getAttribute('aWeight').normalized ? 255 : 1; for (let i = 0; i < I.length / 4; i++) { const p = Math.round(I[i * 4 + 2]); if (p < 0 || p >= n) continue; B[i * 4] = best[p]; W[i * 4] = full; for (let k = 1; k < 4; k++) { B[i * 4 + k] = best[p]; W[i * 4 + k] = 0; } }
}

export class World {
  constructor(renderer, camera) { this.renderer = renderer; this.camera = camera; this.scene = new THREE.Scene(); this.time = uniform(0); this.life = uniform(0); this.green = uniform(0); }

  async build(say) {
    const { renderer, scene, camera } = this;
    say(0, 'light');
    if (config.lite) createNoiseTextures.fine = createTrees.fine = 2;   // a small chip pays dearly for looking along the ground
    this.textures = createNoiseTextures();
    this.rock = makeRockTexture(renderer);
    this.sky = new Sky(renderer, scene, await makeCloudNoise(renderer)); say(0.04, 'clouds');
    this.land = new Land();
    const raise = this.land.raise();
    await this.sky.bake((f) => say(0.04 + 0.08 * f, 'clouds'));
    this.sky.environment();
    this.lighting = createLighting({ scene, camera, renderer, mapSize: config.shadow, ...(config.lite ? { splits: [14, 46, 150], plain: true } : {}) });
    this.lighting.apply({ sunColor: ENV.sunCol, sky: [0.42, 0.62, 1.0], ground: [0.30, 0.34, 0.13], fill: 0.55, env: 0.8 });
    say(0.12, 'mountains'); await raise;
    say(0.27, 'ground');
    this.marks = new Marks(renderer, this.textures.noise);
    const land = this.land.mesh({ textures: this.textures, scar: this.marks.scar }); land.renderOrder = 10; scene.add(land);   // after everything that stands on it: what is covered costs nothing
    this.meadow = new Meadow({ land: this.land, textures: this.textures, marks: this.marks, time: this.time, amount: config.grass });
    scene.add(this.meadow.group);
    say(0.33, 'river');
    const H = this.land.heightAt;
    this.wind = { uniforms: { time: this.time, strength: uniform(1), dir: uniform(new THREE.Vector2(0.86, 0.51)) } };
    this.rubble = new Rubble({ rock: this.rock, noise: this.textures.noise, time: this.time, heightAt: H });
    await this.rubble.make({ slab: 90, lump: 110, shard: 70, boulder: 110, drum: 34, stump: 12, plinth: 9, capital: 6, lintel: 3 });
    this.columns = buildRuins(this.rubble); scatterBoulders(this.rubble, growth, riverX);
    scene.add(this.rubble.group);
    const woods = scatterTrees({
      bounds: [-620, -620, 620, 620], spacing: 11, seed: 21, clumping: 2.1,
      accept: (x, z) => { const r = Math.hypot(x, z), n = this.land.normalAt(x, z, V0, 3), h = H(x, z); if (r < 74 || h > 330 || n.y < 0.72 || Math.abs(x - riverX(z)) < 11) return 0; return r < 130 ? 0.10 : 0.10 + 0.5 * Math.min(1, Math.max(0, (h - 8) / 40)); },
      pick: (x, z, r) => (r.next() < 0.75 ? 'spruce' : 'pine'),
    });
    this.woods = createTrees({ trees: woods, heightAt: H, atmosphere: { uniforms: { sunDir: vec3(...SUN) } }, wind: this.wind, lod: { center: [0, 0], distance: 125, solid: 230 }, species: { spruce: { kind: 'conifer', height: [8, 25], crown: 0.9, radius: 0.24, leaf: 0x4a6a34, leafDry: 0x6b7c3a, bark: 0x4a3a2e }, pine: { kind: 'conifer', height: [7, 19], crown: 0.8, radius: 0.24, leaf: 0x5a7a38, leafDry: 0x84904a, bark: 0x5a4636 } } }); this.woods.group.traverse((o) => { if (o.material) for (const m of [o.material].flat()) m.userData.horizonNode ??= land.material.userData.horizonNode; }); scene.add(this.woods.group);
    this.river = new River({ renderer, scene, land: this.land, textures: this.textures, time: this.time });
    this.river.shoot();
    scene.add(this.river.mesh);
    say(0.40, 'king');
    const king = await sculpt({ name: 'king', solids: SOLIDS, bones: BONES, style: STYLE, box: BOX, voxel: config.voxel }, (f) => say(0.40 + 0.26 * f, 'king'));
    eachStoneWhole(king, BONES.length); this.skin = new Skin(BONES.length, king.seeds.length / 4);
    const mat = stoneMaterial({ green: this.green, skin: this.skin, rock: this.rock, noise: this.textures.noise, heart: HEART, life: this.life, time: this.time });
    this.king = new THREE.Mesh(king.geometry, mat);
    this.kingSeeds = king.seeds; this.kingPlateW = king.plateW; this.king.castShadow = this.king.receiveShadow = true; this.king.frustumCulled = false;
    this.pose = new KingPose(this.land.heightAt);
    const inner = await sculpt({ name: 'core', solids: SOLIDS, bones: BONES, style: { kind: 'plain', inset: 0.2, soft: 0.5 }, box: BOX, voxel: Math.max(0.1, config.voxel * 1.8) });
    this.core = new THREE.Mesh(inner.geometry, stoneMaterial({ skin: this.skin, rock: this.rock, noise: this.textures.noise, heart: HEART, life: this.life, time: this.time, core: true }));
    this.core.frustumCulled = false; this.core.receiveShadow = true; scene.add(this.core);
    scene.add(this.king);
    const joint = await sculpt({ name: 'sockets', solids: SOCKETS, bones: BONES, style: { ...STYLE, spacing: 1.0, soft: 0.02, stiff: 1, plate: 0.45, groove: 0.10, chisel: 0.12, joints: [], fine: [], keep: undefined }, box: BOX, voxel: Math.max(0.085, config.voxel * 1.5) });
    const whole = new Skin(1, joint.seeds.length / 4); this.sockets = new THREE.Mesh(joint.geometry, stoneMaterial({ skin: { matrix: (b, w) => this.skin.matrix(b, w), plateState: whole.plateState }, rock: this.rock, noise: this.textures.noise, heart: HEART, life: this.life, time: this.time, green: this.green, tone: [0.80, 0.78, 0.76], turf: false }));
    this.sockets.frustumCulled = false; this.sockets.castShadow = this.sockets.receiveShadow = true; scene.add(this.sockets);
    this.growth = new Growth({ geometry: king.geometry, skin: this.skin, time: this.time, wind: this.wind, amount: config.grass });
    this.growth.paintFall(this.textures.noise); scene.add(this.growth.group);
    this.eyes = new Eyes({ places: EYES, time: this.time, lid: stoneMaterial({ skin: this.skin, rock: this.rock, noise: this.textures.noise, mossy: 0, tone: [0.42, 0.40, 0.38], scale: 2.2, time: this.time, skinned: false, moving: true, bare: true }) });
    this.eyes.open = 1; scene.add(this.eyes.group);
    say(0.74, 'king');
    const sw = await sculpt({ name: 'sword', ...SWORD, voxel: config.voxel * 0.8 });
    const smat = stoneMaterial({ skin: new Skin(1, sw.seeds.length / 4), rock: this.rock, noise: this.textures.noise, mossy: 0, tone: [0.74, 0.78, 0.86], time: this.time, skinned: false, moving: true, life: this.life });
    this.sword = new THREE.Mesh(sw.geometry, smat); this.sword.castShadow = this.sword.receiveShadow = true;
    this.sword.matrixAutoUpdate = false; scene.add(this.sword); this.setPose({});
    this.crust = new Crust(); await this.crust.make({ rock: this.rock, noise: this.textures.noise, time: this.time, voxel: Math.max(0.1, config.voxel * 1.9), heightAt: H, x: 0, z: -14, yaw: 0 });
    this.crustTurf = new Growth({ geometry: this.crust.geometry, skin: this.crust.skin, time: this.time, wind: this.wind, amount: config.grass * 1.3, mound: true });
    scene.add(this.crust.mesh, this.crustTurf.group); this.crust.mesh.visible = false; this.crustTurf.group.visible = false;
    say(0.80, 'done'); this.hero = new Hero({ heightAt: H, noise: this.textures.noise }); await this.hero.make(config.heroVoxel, (f) => say(0.80 + 0.17 * f, 'done')); scene.add(this.hero.group); for (const [o, n] of [[this.hero.group, -5], [this.king, -4], [this.sword, -4], [this.sockets, -3], [this.core, -2], [this.rubble.group, -1]]) o.traverse((x) => { if (x.isMesh && !x.renderOrder && !x.material.transparent) x.renderOrder = n; });   /* what stands in front first: what it covers is never painted */ this.breeze = new THREE.Vector3(3.6, 0.35, 2.1);
    say(1, 'warm');
  }
  /** Starts the fight's world: controller, effects, eye. */
  begin() { this.fight = new Fight(this, this.camera); if (this.state) this.detail(this.state); return this.fight; }
  /** How much of everything is drawn just now (core/pace.js). */
  detail(S) {
    const was = this.state ?? {}; this.state = S; if (S.shadow !== was.shadow) this.lighting.detail(S.shadow); if (S.trees !== was.trees) this.woods.detail(S.trees);
    if (S.grass !== was.grass) { this.meadow.detail(S.grass); const k = Math.max(0.5, S.grass); this.growth.detail(k); this.crustTurf.detail(k); } this.rubble.amount = S.dust; if (this.fight) this.fight.fx.amount = S.dust;
  }
  /** Puts the king in one pose (tools, stills). */
  setPose(p) { this.life.value = 1;
    this.pose.apply({ ...REST, ...p });
    this.showKing();
  }
  /** Everything as it was before he woke, or in the middle of waking (tools). */
  sleep(t = 0) {
    this.pose.x = 0; this.pose.z = -14; this.crust.mesh.visible = this.crustTurf.group.visible = true;
    this.scrub('wake', t); this.eyes.open = t > 1 ? 1 : 0; this.life.value = t > 1 ? 1 : 0;
  }
  /** The warrior alone, run forward in small steps from standing (tools). plan(t) gives what the player asks for. */
  heroRun(until, plan, x = 0, z = 30, yaw = Math.PI) {
    this.hero.place(x, z, yaw); const n = Math.round(until * 60); let k = 0;
    for (let i = 0; i < n; i++) { const p = plan(i / 60, this.hero) ?? {}; this.hero.update(1 / 60, { ...p, wind: this.breeze, time: i / 60 }); k++; } return k;
  }
  scrub(name, t) { this.life.value = 1; this.pose.apply(CLIPS[name].sample(t, {})); this.showKing(); }
  showKing() {
    this.pose.rig.skin(this.skin.data); this.skin.attr.needsUpdate = true;
    this.sword.matrix.compose(this.pose.sword.p, this.pose.sword.q, ONE); this.sword.matrixWorldNeedsUpdate = true;
  }
  update(t, dt = 1 / 60) {
    this.time.value = t; this.sky.turn.value = t * 0.00016;
    if (!this.fight) this.rubble.update(dt);   // in a fight the stones fall with its steps, not with the pictures
    this.rubble.sort(this.camera.position); this.river.update(dt);
    this.growth.update(this.pose.rig, dt, this.camera, this.land.heightAt, t); this.eyes.update(this.pose.rig, this.camera.position);
    this.marks.update(dt); this.meadow.update(this.camera, dt); if (this.hero?.pos) this.lighting.closeness(Math.hypot(this.camera.position.x - this.hero.pos.x, this.camera.position.y - this.hero.pos.y - 1.4, this.camera.position.z - this.hero.pos.z));
  }
}
