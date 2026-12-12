import { singleVerticalHopStickStudy, singleLegBoxJumpStudy, singleDropLandingStudy } from './plyometric-single340.js';
import { alternatingBoxPushOffStudy, lateralBoxPushOffStudy } from './plyometric-box-drive340.js';
import { hurdleHopToSprintStudy } from './plyometric-transition340.js';
import { aMarchStudy, aSkipStudy, bSkipStudy, straightLegRunStudy } from './speed-technique340.js';
import { wallAccelerationMarchStudy, wallAccelerationSwitchStudy } from './speed-wall340.js';
import { fallingStartSprintStudy, wicketRunStudy } from './speed-running340.js';
import { sprintToDecelerationStudy, lateralShuffleToSprintStudy, backpedalToSprintStudy, crossoverStepStartStudy } from './agility-transition340.js';
import { threeConeLDrillStudy, figureEightConeRunStudy } from './agility-curves340.js';

export const plyometric340Studies=[singleVerticalHopStickStudy,singleLegBoxJumpStudy,alternatingBoxPushOffStudy,lateralBoxPushOffStudy,singleDropLandingStudy,hurdleHopToSprintStudy] as const;
export const speed340Studies=[aMarchStudy,aSkipStudy,bSkipStudy,straightLegRunStudy,wallAccelerationMarchStudy,wallAccelerationSwitchStudy,fallingStartSprintStudy,wicketRunStudy] as const;
export const agility340Studies=[sprintToDecelerationStudy,lateralShuffleToSprintStudy,backpedalToSprintStudy,crossoverStepStartStudy,threeConeLDrillStudy,figureEightConeRunStudy] as const;
export const expansion340Studies=[...plyometric340Studies,...speed340Studies,...agility340Studies] as const;
