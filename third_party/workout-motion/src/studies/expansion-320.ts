import { upperPlyometric320Studies } from './plyometric-upper320.js';
import { platformPlyometric320Studies } from './plyometric-platform320.js';
import { hopPlyometric320Studies } from './plyometric-hops320.js';
import { specialPlyometric320Studies } from './plyometric-special320.js';
import { ladder320Studies } from './agility-ladder320.js';
import { cone320Studies } from './agility-cones320.js';

export const plyometric320Studies=[...upperPlyometric320Studies,...platformPlyometric320Studies,...hopPlyometric320Studies,...specialPlyometric320Studies] as const;
export const agility320Studies=[...ladder320Studies,...cone320Studies] as const;
export const expansion320Studies=[...plyometric320Studies,...agility320Studies] as const;
