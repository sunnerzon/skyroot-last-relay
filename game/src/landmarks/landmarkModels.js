// Names the theme data may use for `model`, and who builds them.
// Every builder receives { stone, glow, colors, solids, anchors, addMoving, addWater, addBeam }.
import { buildHeartRing } from './heartRingModel.js';
import { buildCopperwindRelay, buildGlasswaterRelay, buildWhisperwoodRelay } from './relayTowerModels.js';
import { buildColumnGate, buildCrystalCluster, buildLookout } from './whisperwoodModels.js';
import { buildSteppedFalls } from './fallsModel.js';
import { buildWindmill } from './windmillModel.js';
import { buildWindpostCamp } from './campModel.js';

export const landmarkModels = {
  heartRing: buildHeartRing,
  glasswaterRelay: buildGlasswaterRelay,
  copperwindRelay: buildCopperwindRelay,
  whisperwoodRelay: buildWhisperwoodRelay,
  steppedFalls: buildSteppedFalls,
  columnGate: buildColumnGate,
  lookout: buildLookout,
  crystalCluster: buildCrystalCluster,
  windmill: buildWindmill,
  windpostCamp: buildWindpostCamp,
};
