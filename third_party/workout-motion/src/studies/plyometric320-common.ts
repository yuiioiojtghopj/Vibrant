import { add, BODY, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { ballistic, hermitePoint } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';

/** New drawings only: ballistic hip, zero-velocity sole release and touchdown. */
export function contactFlight(a:JumpFrame,b:JumpFrame,q:number,seconds:number,tuck=.1):JumpFrame {
 const sample=(p:number)=>ballistic(a,b,p,seconds,tuck),f=sample(q),edge=.04;
 for(const i of [0,1] as const){
  const ankle=(p:number)=>sample(p).ankles[i],velocity=(p:number)=>mul(sub(ankle(p+1e-6),ankle(p-1e-6)),1/(2e-6*seconds));
  if(q<edge)f.ankles[i]=hermitePoint(ankle(0),ankle(edge),v(0,0,0),velocity(edge),q/edge,seconds*edge);
  if(q>1-edge)f.ankles[i]=hermitePoint(ankle(1-edge),ankle(1),velocity(1-edge),v(0,0,0),(q-1+edge)/edge,seconds*edge);
 }
 return f;
}
/** Keep the arm swing clear of the chest without changing the shared renderer. */
export function openJumpArms(p:StudyPose):StudyPose {
 const across=unit(sub(p.joints.rightShoulder,p.joints.leftShoulder));
 for(const [side,sign] of [['left',-1],['right',1]] as const){
  const shoulder=p.joints[`${side}Shoulder`],elbow=p.joints[`${side}Elbow`],wrist=p.joints[`${side}Wrist`];
  const upper=unit(sub(elbow,shoulder)),lower=sub(wrist,elbow),outward=unit(add(mul(upper,Math.sqrt(1+.16*.16)),mul(across,sign*(.42-.16))));
  p.joints[`${side}Elbow`]=add(shoulder,mul(outward,BODY.upperArm));p.joints[`${side}Wrist`]=add(p.joints[`${side}Elbow`],lower);
 }
 return p;
}
export function flightAnkleEdge(sample:(q:number)=>Vec3,q:number,seconds:number):Vec3 {
 const edge=.04,velocity=(p:number)=>mul(sub(sample(p+1e-6),sample(p-1e-6)),1/(2e-6*seconds));
 return q<edge?hermitePoint(sample(0),sample(edge),v(0,0,0),velocity(edge),q/edge,seconds*edge):q>1-edge?hermitePoint(sample(1-edge),sample(1),velocity(1-edge),v(0,0,0),(q-1+edge)/edge,seconds*edge):sample(q);
}
