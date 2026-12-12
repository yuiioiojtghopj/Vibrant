import type { MotionStudy, StudyPose } from './rig.js';
import { study } from './expansion-common.js';
export type Category = 'plyometric'|'conditioning'|'strength'|'accessory'|'core'|'bodyweight'|'kettlebell'|'agility'|'speed'|'dumbbell'|'cable'|'machine'|'mobility'|'barbell';
export type Mark = readonly [number,string,string];
export interface Entry {study:MotionStudy; category:Category; english:{subtitle:string;keyframes:string[]}}
export function entry(category:Category,id:string,label:string,chinese:string,zh:string,en:string,seconds:number,pose:(phase:number)=>StudyPose,marks:readonly Mark[]):Entry {
 return {category,study:study(id,label,chinese,zh,pose,marks.map(([phase,label])=>({phase,label})),Math.round(seconds*1000)),english:{subtitle:en,keyframes:marks.map(m=>m[2])}};
}
