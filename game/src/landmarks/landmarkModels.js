// Names the theme data may use for `model`, and who builds them.
// Every builder receives { stone, glow, colors, solids, anchors, ground, addMoving, addWater, addBeam, addHalo }.
import { buildHeartRing } from './heartRingModel.js';
import { buildCopperwindRelay, buildGlasswaterRelay, buildWhisperwoodRelay } from './relayTowerModels.js';
import { buildColumnGate, buildCrystalCluster, buildLookout } from './whisperwoodModels.js';
import { buildPylon } from './pylonModel.js';
import { buildSteppedFalls } from './fallsModel.js';
import { buildWindmill } from './windmillModel.js';
import { buildWindpostCamp } from './campModel.js';
import { buildElderPine, buildFallenLog, buildStoneGate } from './groveModels.js';
import { buildDrownedArch, buildLowWall, buildRuinCorner, buildStandingStone } from './ruinModels.js';
import { buildFlagRow, buildGrandstand, buildRaceGate, buildRockArch } from './racewayModels.js';
import { buildPennantMast, buildRustedSail, buildSporeLantern, buildSunDial, buildTideOrgan, buildWindChime } from './wonderModels.js';

export const landmarkModels = {
  heartRing: buildHeartRing,
  glasswaterRelay: buildGlasswaterRelay,
  copperwindRelay: buildCopperwindRelay,
  whisperwoodRelay: buildWhisperwoodRelay,
  relayPylon: buildPylon,
  steppedFalls: buildSteppedFalls,
  columnGate: buildColumnGate,
  lookout: buildLookout,
  crystalCluster: buildCrystalCluster,
  windmill: buildWindmill,
  windpostCamp: buildWindpostCamp,
  stoneGate: buildStoneGate,
  fallenLog: buildFallenLog,
  elderPine: buildElderPine,
  standingStone: buildStandingStone,
  lowWall: buildLowWall,
  ruinCorner: buildRuinCorner,
  drownedArch: buildDrownedArch,
  flagRow: buildFlagRow,
  rockArch: buildRockArch,
  raceGate: buildRaceGate,
  grandstand: buildGrandstand,
  windChime: buildWindChime,
  sporeLantern: buildSporeLantern,
  rustedSail: buildRustedSail,
  pennantMast: buildPennantMast,
  tideOrgan: buildTideOrgan,
  sunDial: buildSunDial,
};
