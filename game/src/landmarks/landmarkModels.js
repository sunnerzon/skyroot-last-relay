// Names the theme data may use for `model`, and who builds them.
// Every builder receives { stone, glow, colors, solids, anchors, ground, arms, addMoving, addWater, addBeam, addHalo }.
import { buildHeartRing } from './heartRingModel.js';
import { buildCopperwindRelay, buildGlasswaterRelay, buildWhisperwoodRelay } from './relayTowerModels.js';
import { buildColumnGate, buildCrystalCluster, buildLookout } from './whisperwoodModels.js';
import { buildPylon } from './pylonModel.js';
import { buildSteppedFalls } from './fallsModel.js';
import { buildCrownMill, buildWindmill } from './windmillModel.js';
import { buildWindpostCamp } from './campModel.js';
import { buildElderPine, buildFallenLog, buildStoneGate } from './groveModels.js';
import { buildAqueduct, buildDrownedArch, buildLowWall, buildRuinCorner, buildStandingStone, buildWayPost } from './ruinModels.js';
import { buildFlagRow, buildGrandstand, buildRaceFence, buildRaceGate, buildRockArch, buildTurnBoard } from './racewayModels.js';
import { buildForkSign } from './signModels.js';
import { buildKiteVillage } from './kiteVillageModel.js';
import { buildLanternTree } from './lanternTreeModel.js';
import { buildBuoy, buildJetty, buildSkerry, buildTideLight } from './shoreModels.js';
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
  crownMill: buildCrownMill,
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
  raceFence: buildRaceFence,
  turnBoard: buildTurnBoard,
  aqueduct: buildAqueduct,
  wayPost: buildWayPost,
  forkSign: buildForkSign,
  kiteVillage: buildKiteVillage,
  lanternTree: buildLanternTree,
  tideLight: buildTideLight,
  jetty: buildJetty,
  buoy: buildBuoy,
  skerry: buildSkerry,
  windChime: buildWindChime,
  sporeLantern: buildSporeLantern,
  rustedSail: buildRustedSail,
  pennantMast: buildPennantMast,
  tideOrgan: buildTideOrgan,
  sunDial: buildSunDial,
};
