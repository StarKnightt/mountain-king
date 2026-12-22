// URL options and picture tiers.
//   ?hud=0         no interface at all (recordings, checks)
//   ?q=low|medium|high|film   one fixed picture, for tools. Visitors choose in the menu, or leave it on auto
//   ?step=n        start this many steps down (tools)
const params = new URLSearchParams(location.search);
const KEEP = 'mountain-king:picture', remember = (o) => { try { localStorage.setItem(KEEP, JSON.stringify(o)); } catch {} }, recall = () => { try { return JSON.parse(localStorage.getItem(KEEP)) ?? {}; } catch { return {}; } };
/** What has to be known before anything is built. Everything else gives way while the game runs: core/pace.js */
const TIERS = {
  low: { cloudSize: [2048, 512], cloudSteps: 40, cloudTakes: 2, voxel: 0.100, heroVoxel: 0.0115, grass: 0.45, shadow: 1024, maxPixels: 1280 * 720, maxDpr: 2, samples: 1, lite: true, slow: 27, start: 0 },
  medium: { cloudSize: [3072, 768], cloudSteps: 56, cloudTakes: 2, voxel: 0.070, heroVoxel: 0.0080, grass: 0.75, shadow: 1536, maxPixels: 1600 * 900, maxDpr: 2, samples: 4, lite: false, slow: 19.5, start: 0 },
  high: { cloudSize: [4096, 1024], cloudSteps: 72, cloudTakes: 3, voxel: 0.056, heroVoxel: 0.0068, grass: 1, shadow: 2048, maxPixels: 1920 * 1080, maxDpr: 2, samples: 4, lite: false, slow: 19.5, start: 0 },
  film: { cloudSize: [8192, 2048], cloudSteps: 128, cloudTakes: 4, voxel: 0.045, heroVoxel: 0.0055, grass: 1.6, shadow: 4096, maxPixels: 3840 * 2160, maxDpr: 1, samples: 4, lite: false, slow: 1e9, start: 0 },
};
export const PICTURES = ['auto', 'low', 'medium', 'high'];
const kept = recall(), forced = TIERS[params.get('q')] ? params.get('q') : null, picture = forced ?? (PICTURES.includes(kept.picture) ? kept.picture : 'auto');
export const config = { params, picture, forced: !!forced, hud: params.get('hud') !== '0', view: params.get('view'), kept,
  /** Settles on a tier, before the world is built. */
  use(tier) { Object.assign(this, TIERS[tier], { tier }); if (this.picture === 'high' && !this.forced) this.maxPixels = 2560 * 1440; },
  keep(o) { Object.assign(kept, o); if (!this.forced) remember(kept); } };
config.use(forced ?? (picture === 'auto' ? 'high' : picture));
