// Builds everything that stands in the valley, in order.
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { config } from './config.js';
import { createNoiseTextures } from './lib/noise-textures.js';
import { makeCloudNoise } from './world/cloudnoise.js';
import { Sky } from './world/sky.js';
import { ENV } from './world/env.js';
import { Land } from './world/land.js';
import { createLighting } from './world/lighting.js';
import { makeRockTexture } from './core/rocktex.js';
import { sculpt } from './sdf/build.js';
import { SOLIDS, BONES, STYLE, BOX, HEART, SWORD } from './giant/body.js';
import { Skin, stoneMaterial } from './giant/stone.js';

export class World {
  constructor(renderer, camera) { this.renderer = renderer; this.camera = camera; this.scene = new THREE.Scene(); this.time = uniform(0); }

  async build(say) {
    const { renderer, scene, camera } = this;
    say(0, 'light');
    this.textures = createNoiseTextures();
    this.rock = makeRockTexture(renderer);
    this.sky = new Sky(renderer, scene, await makeCloudNoise(renderer));
    this.land = new Land();
    const raise = this.land.raise();
    await this.sky.bake((f) => f === 1 && say(0.2, 'clouds'));
    this.sky.environment();
    this.lighting = createLighting({ scene, camera, renderer, mapSize: config.shadow });
    this.lighting.apply({ sunColor: ENV.sunCol, sky: [0.42, 0.62, 1.0], ground: [0.30, 0.34, 0.13], fill: 0.55, env: 0.8 });
    await raise;
    say(0.4, 'mountains');
    const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
    scene.add(this.land.mesh({ textures: this.textures, scar: blank }));
    say(0.5, 'ground');
    const king = await sculpt({ name: 'king', solids: SOLIDS, bones: BONES, style: STYLE, box: BOX, voxel: config.voxel });
    this.skin = new Skin(BONES.length, king.seeds.length / 4);
    const mat = stoneMaterial({ skin: this.skin, rock: this.rock, noise: this.textures.noise, heart: HEART, time: this.time });
    this.king = new THREE.Mesh(king.geometry, mat);
    this.king.castShadow = this.king.receiveShadow = true; this.king.frustumCulled = false;
    this.king.position.set(0, this.land.heightAt(0, 0), 0);
    scene.add(this.king);
    say(0.8, 'king');
    const sw = await sculpt({ name: 'sword', ...SWORD, voxel: config.voxel * 0.8 });
    const smat = stoneMaterial({ skin: new Skin(1, sw.seeds.length / 4), rock: this.rock, noise: this.textures.noise, mossy: 0.35, time: this.time });
    this.sword = new THREE.Mesh(sw.geometry, smat); this.sword.castShadow = this.sword.receiveShadow = true;
    this.sword.position.set(-9, 3, 0); scene.add(this.sword);
    say(1, 'done');
  }
  update(t) { this.time.value = t; this.sky.turn.value = t * 0.00016; }
}
