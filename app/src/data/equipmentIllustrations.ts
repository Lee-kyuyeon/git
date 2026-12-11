import type { Equipment } from '@core';

// Generated concept illustrations. A cell is included only when its visible
// equipment category is recognizable; it is not a manufacturer/model match.
type Illustration = readonly [sheet: number, cell: number];
export const EQUIPMENT_ILLUSTRATIONS: Partial<Record<Exclude<Equipment, 'bodyweight'>, Illustration>> = {
  benchPressRack: [1, 0], olympicBench: [1, 0], olympicInclineBench: [1, 1], olympicDeclineBench: [1, 2],
  workoutBench: [1, 3], preacherBench: [1, 4], powerRack: [1, 5], lowCable: [1, 6],
  assistedMachine: [1, 7], landmine: [1, 8], trapBar: [1, 9], verticalKneeRaise: [1, 10], gluteHamRaiseMachine: [1, 11],
  seatedLegPress: [2, 0], hipThrustMachine: [2, 2], hipExtensionMachine: [2, 3], beltSquatMachine: [2, 4],
  pendulumSquatMachine: [2, 5], vSquatMachine: [2, 6], reverseHyperMachine: [2, 7],
  plateTBarMachine: [2, 9], plateChestSupportedTBar: [2, 10], plateBentLateralMachine: [2, 11],
  plateLowRow: [3, 0], plateHighRow: [3, 1], plateLatPulldown: [3, 3], plateShoulderPress: [3, 4],
  plateBenchPress: [3, 5], plateChest: [3, 6], plateInclineChest: [3, 7], plateSeatedRow: [3, 10], platePecFly: [3, 11],
  platePreacher: [4, 0], plateShrug: [4, 1], plateSeatedCalf: [4, 2], plateLyingCrunch: [4, 4],
  plateCrunch: [4, 5], plateGlute: [4, 6], plateHipThrust: [4, 7], plateBeltSupportHipThrust: [4, 8],
  plateStandingLateral: [4, 9], platePullover: [4, 10], plateDip: [4, 11],
  plateLegExtension: [5, 0], plateHackSquat: [5, 1], plateSquatLunge: [5, 3],
  barbell: [6, 0], squatRack: [6, 1], dumbbell: [6, 2], kettlebell: [6, 3], bench: [6, 4],
  pullupBar: [6, 5], dipStation: [6, 6], band: [6, 7], cable: [6, 8], latPulldown: [6, 9],
  legPress: [6, 10], hackSquat: [6, 11],
  legExtension: [7, 0], legCurl: [7, 1], hipMachine: [7, 2], calfMachine: [7, 3],
  chestPressMachine: [7, 4], shoulderPressMachine: [7, 5], pecDeck: [7, 6],
  rowMachine: [7, 7], seatedRowMachine: [7, 7], uprightBike: [7, 8], stationaryBike: [7, 9], recumbentBike: [7, 10], treadmill: [7, 11],
  elliptical: [8, 0], preacherCurlMachine: [8, 1], seatedBackExtension: [8, 2], torsoRotationMachine: [8, 3],
  inclineChestMachine: [8, 4], lateralRaiseMachine: [8, 5], crunchMachine: [8, 7], smithMachine: [8, 8],
  crossoverCable: [8, 9], flatBench: [8, 10], inclineBench: [8, 11],
  backExtensionBench: [9, 0], situpBench: [9, 1], declineBench: [9, 1], weightPlate: [9, 2],
  verticalLegPress: [10, 0], plateStandingLegCurl: [10, 1], plateWidePulldown: [10, 2], plateHipPress: [10, 6],
  plateDeclineChest: [11, 0], plateWideChest: [11, 1], plateAngledCalf: [11, 2],
};
