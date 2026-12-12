import { machinePulloverStudy, machineHighRowStudy } from './gym-machine-pull360.js';
import { machineLateralRaiseStudy, seatedDipMachineStudy } from './gym-machine-push360.js';
import { machineAbdominalCrunchStudy, seatedBackExtensionMachineStudy } from './gym-machine-core360.js';
import { gluteKickbackMachineStudy } from './gym-machine-lower360.js';
import { rotaryTorsoMachineStudy } from './gym-machine-rotation360.js';
import { arnoldPressStudy, singleArmDumbbellBenchPressStudy, pushJerkStudy } from './gym-strength-push360.js';
import { zercherSquatStudy, barbellBoxSquatStudy } from './gym-strength-squat360.js';
import { meadowsRowStudy, cleanPullStudy } from './gym-strength-pull360.js';
import { sideLyingDumbbellExternalRotationStudy, singleArmDumbbellZPressStudy, zottmanCurlStudy } from './gym-accessory-upper360.js';
import { halfKneelingCableLiftStudy } from './gym-accessory-cable360.js';
import { gluteHamRaiseStudy } from './gym-accessory-ghr360.js';

export const machine360Studies=[machinePulloverStudy,machineHighRowStudy,machineLateralRaiseStudy,seatedDipMachineStudy,machineAbdominalCrunchStudy,seatedBackExtensionMachineStudy,gluteKickbackMachineStudy,rotaryTorsoMachineStudy] as const;
export const strength360Studies=[arnoldPressStudy,singleArmDumbbellBenchPressStudy,zercherSquatStudy,barbellBoxSquatStudy,meadowsRowStudy,cleanPullStudy,pushJerkStudy] as const;
export const accessory360Studies=[sideLyingDumbbellExternalRotationStudy,singleArmDumbbellZPressStudy,zottmanCurlStudy,halfKneelingCableLiftStudy,gluteHamRaiseStudy] as const;
export const expansion360Studies=[...machine360Studies,...strength360Studies,...accessory360Studies] as const;
