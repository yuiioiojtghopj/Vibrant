import { add, bendJoint, blend, BODY, cross, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';

export type Pair = [number, number];
export interface JumpFrame {
  hip: Vec3; ankles: [Vec3, Vec3]; lean: number; arms: Pair; elbows: Pair;
  pitches: Pair; heading?: number; footHeadings?: Pair; roll?: number;
}
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp(x); return t*t*(3-2*t); };
export const norm = (p: number) => ((p % 1) + 1) % 1;
export const mix = (a: number,b: number,t: number) => a+(b-a)*t;
export const frac = (t: number,a: number,b: number) => clamp((t-a)/(b-a));
export const turn = (p: Vec3,h=0) => v(p.x*Math.cos(h)+p.z*Math.sin(h),p.y,-p.x*Math.sin(h)+p.z*Math.cos(h));
export const hermite = (a:number,b:number,va:number,vb:number,q:number,seconds:number) =>
  (2*q*q*q-3*q*q+1)*a+(q*q*q-2*q*q+q)*seconds*va+(-2*q*q*q+3*q*q)*b+(q*q*q-q*q)*seconds*vb;
export const hermitePoint = (a:Vec3,b:Vec3,va:Vec3,vb:Vec3,q:number,seconds:number) =>
  v(hermite(a.x,b.x,va.x,vb.x,q,seconds),hermite(a.y,b.y,va.y,vb.y,q,seconds),hermite(a.z,b.z,va.z,vb.z,q,seconds));
export function between(a:JumpFrame,b:JumpFrame,q:number):JumpFrame {
  const s=smooth(q), ap=a.footHeadings??[a.heading??0,a.heading??0], bp=b.footHeadings??[b.heading??0,b.heading??0];
  return {hip:blend(a.hip,b.hip,s),ankles:[blend(a.ankles[0],b.ankles[0],s),blend(a.ankles[1],b.ankles[1],s)],
    lean:mix(a.lean,b.lean,s),arms:[mix(a.arms[0],b.arms[0],s),mix(a.arms[1],b.arms[1],s)],
    elbows:[mix(a.elbows[0],b.elbows[0],s),mix(a.elbows[1],b.elbows[1],s)],
    pitches:[mix(a.pitches[0],b.pitches[0],s),mix(a.pitches[1],b.pitches[1],s)],
    heading:mix(a.heading??0,b.heading??0,s),footHeadings:[mix(ap[0],bp[0],s),mix(ap[1],bp[1],s)],roll:mix(a.roll??0,b.roll??0,s)};
}
/** Ankle locations are solved around the actual distal sole, not a joint proxy. */
export function plantedAnkle(flat:Vec3,pitch:number,heading=0):Vec3 {
  const f=turn(v(0,Math.sin(pitch),Math.cos(pitch)),heading), n=turn(v(0,Math.cos(pitch),-Math.sin(pitch)),heading);
  return sub(add(flat,turn(v(0,-.07,.19),heading)),add(mul(f,.19),mul(n,-.07)));
}
export const flatFeet = (center=v(0,0,0),half=.17,heading=0):[Vec3,Vec3] =>
  [add(center,turn(v(-half,.07,0),heading)),add(center,turn(v(half,.07,0),heading))];
export function frame(hip=v(0,.925,0),feet=flatFeet(),lean=.025,arms=.08,elbows=.25):JumpFrame {
  return {hip,ankles:feet,lean,arms:[arms,arms],elbows:[elbows,elbows],pitches:[0,0]};
}
export function plant(f:JumpFrame,flats:[Vec3,Vec3],pitches:Pair):JumpFrame {
  return {...f,pitches,ankles:flats.map((p,i)=>plantedAnkle(p,pitches[i],f.footHeadings?.[i]??f.heading??0)) as [Vec3,Vec3]};
}
const G=9.81;
export const flightVelocity = (a:JumpFrame,b:JumpFrame,seconds:number) =>
  v((b.hip.x-a.hip.x)/seconds,(b.hip.y-a.hip.y)/seconds+G*seconds/2,(b.hip.z-a.hip.z)/seconds);
export function ballistic(a:JumpFrame,b:JumpFrame,q:number,seconds:number,tuck=.10):JumpFrame {
  const out=between(a,b,q), velocity=flightVelocity(a,b,seconds), elapsed=q*seconds;
  out.hip=add(add(a.hip,mul(velocity,elapsed)),v(0,-G*elapsed*elapsed/2,0));
  out.ankles=[0,1].map(i=>add(out.hip,blend(sub(a.ankles[i],a.hip),sub(b.ankles[i],b.hip),smooth(q)))) as [Vec3,Vec3];
  for(const a of out.ankles) a.y+=tuck*Math.sin(Math.PI*q)**2;
  return out;
}
export function launch(a:JumpFrame,b:JumpFrame,q:number,seconds:number,velocity:Vec3,flats:[Vec3,Vec3]):JumpFrame {
  const out=between(a,b,q); out.hip=hermitePoint(a.hip,b.hip,v(0,0,0),velocity,q,seconds);
  return plant(out,flats,[b.pitches[0]*smooth(frac(q,.35,1)),b.pitches[1]*smooth(frac(q,.35,1))]);
}
export function absorb(a:JumpFrame,b:JumpFrame,q:number,seconds:number,velocity:Vec3,flats:[Vec3,Vec3]):JumpFrame {
  const out=between(a,b,q); out.hip=hermitePoint(a.hip,b.hip,velocity,v(0,0,0),q,seconds);
  return plant(out,flats,[a.pitches[0]*(1-smooth(frac(q,0,.50))),a.pitches[1]*(1-smooth(frac(q,0,.50)))]);
}
/** Camera offset is subtracted from every world-space part, preserving real planted contacts. */
export function jumpPose(f:JumpFrame,offset=v(0,0,0),camera:StudyPose['camera']={yaw:-48,pitch:9,viewBox:'-20 -30 400 390'}):StudyPose {
  const heading=f.heading??0, roll=f.roll??0;
  const up=turn(v(Math.sin(roll),Math.cos(roll)*Math.cos(f.lean),Math.cos(roll)*Math.sin(f.lean)),heading);
  const across=turn(v(Math.cos(roll),-Math.sin(roll)*Math.cos(f.lean),-Math.sin(roll)*Math.sin(f.lean)),heading), forward=unit(cross(across,up));
  const shoulders=add(f.hip,mul(up,BODY.torso));
  const joints={} as StudyPose['joints'];
  const pose:StudyPose={joints,feet:'air',footFrames:{},groundContacts:[],exactSurfaceContours:true,surfaceFeet:true,
    shorts:{hipFlexion:true,anchoredWaist:true,continuousYoke:true},localOcclusion:{hips:true,elbows:true},camera};
  joints.head=sub(add(shoulders,mul(up,.235)),offset); joints.neck=sub(add(shoulders,mul(up,.115)),offset);
  for(const [i,side,sign] of [[0,'left',-1],[1,'right',1]] as const) {
    const hip=add(f.hip,mul(turn(v(1,0,0),heading),sign*BODY.hipHalf));
    const shoulder=add(shoulders,mul(across,sign*BODY.shoulderHalf)), ankle=f.ankles[i];
    const knee=bendJoint(hip,ankle,BODY.thigh,BODY.shin,turn(v(sign*.075,0,1),heading));
    const upper=unit(add(add(mul(forward,Math.sin(f.arms[i])),mul(up,-Math.cos(f.arms[i]))),mul(across,sign*.16)));
    const lower=unit(add(add(mul(forward,Math.sin(f.arms[i]+f.elbows[i])),mul(up,-Math.cos(f.arms[i]+f.elbows[i]))),mul(across,sign*.09)));
    const elbow=add(shoulder,mul(upper,BODY.upperArm)), wrist=add(elbow,mul(lower,BODY.forearm));
    const pitch=f.pitches[i], footHeading=f.footHeadings?.[i]??heading;
    const footForward=turn(v(0,Math.sin(pitch),Math.cos(pitch)),footHeading), normal=turn(v(0,Math.cos(pitch),-Math.sin(pitch)),footHeading);
    Object.assign(joints,{[side+'Hip']:sub(hip,offset),[side+'Shoulder']:sub(shoulder,offset),[side+'Knee']:sub(knee,offset),[side+'Ankle']:sub(ankle,offset),[side+'Elbow']:sub(elbow,offset),[side+'Wrist']:sub(wrist,offset),[side+'Toe']:sub(add(add(ankle,mul(footForward,.17)),mul(normal,-.045)),offset)});
    pose.footFrames![side]={forward:footForward,normal};
  }
  return pose;
}
