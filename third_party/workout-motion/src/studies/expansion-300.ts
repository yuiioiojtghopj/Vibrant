import { rotationMobilityStudies } from './mobility-rotation.js';
import { supportMobilityStudies } from './mobility-support.js';
import { supportFoundationStudies } from './foundation-support.js';
import { hipFoundationStudies } from './foundation-hips.js';
import { standingFoundationStudies } from './foundation-standing.js';
import { upperBandStudies } from './bands-upper.js';
import { lowerBandStudies } from './bands-lower.js';
import { accessoryBandStudies } from './bands-accessory.js';
import { supinePilatesStudies } from './pilates-supine.js';
import { sidePilatesStudies } from './pilates-side.js';
import { pronePilatesStudies } from './pilates-prone.js';
import { pilatesSawStudy, pilatesSpineTwistStudy, pilatesSpineStretchStudy } from './pilates-seated.js';

// Append only actual authored definitions, in the authorized fifty-item order.
export const band300Studies = [...upperBandStudies, ...lowerBandStudies, ...accessoryBandStudies] as const;
export const pilates300Studies = [...supinePilatesStudies, ...sidePilatesStudies, pilatesSawStudy, ...pronePilatesStudies, pilatesSpineTwistStudy, pilatesSpineStretchStudy] as const;
export const accessory300Studies = [...standingFoundationStudies, ...hipFoundationStudies, ...supportFoundationStudies] as const;
export const mobility300Studies = [...rotationMobilityStudies, ...supportMobilityStudies] as const;
export const expansion300Studies = [...band300Studies, ...pilates300Studies, ...accessory300Studies, ...mobility300Studies] as const;
