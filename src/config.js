// URL options and quality tiers.
//   ?hud=0         no interface at all (recordings, checks)
//   ?q=low|high|film
//   ?view=giant    look at one thing on its own (tools)
const params = new URLSearchParams(location.search);
const TIERS = {
  low: { cloudSize: [2048, 512], cloudSteps: 48, cloudTakes: 2, voxel: 0.085, heroVoxel: 0.0095, grass: 0.45, shadow: 1024, maxPixels: 1280 * 720, maxDpr: 1 },
  high: { cloudSize: [4096, 1024], cloudSteps: 72, cloudTakes: 3, voxel: 0.056, heroVoxel: 0.0068, grass: 1, shadow: 2048, maxPixels: 1920 * 1080, maxDpr: 2 },
  film: { cloudSize: [8192, 2048], cloudSteps: 128, cloudTakes: 4, voxel: 0.045, heroVoxel: 0.0055, grass: 1.6, shadow: 4096, maxPixels: 3840 * 2160, maxDpr: 1 },
};
const tier = TIERS[params.get('q')] ? params.get('q') : 'high';
export const config = { params, tier, ...TIERS[tier], hud: params.get('hud') !== '0', view: params.get('view') };
