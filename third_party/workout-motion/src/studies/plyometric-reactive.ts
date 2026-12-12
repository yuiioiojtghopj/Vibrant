import { contactFlight } from './plyometric320-common.js';
import { add, v } from './rig.js';
import type { StudyPose } from './rig.js';
import { study } from './expansion-common.js';
import { between, flatFeet, flightVelocity, frac, frame, hermitePoint, jumpPose, norm, plant } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
const keys=(a:readonly (readonly [number,string])[])=>a.map(([phase,label])=>({phase,label}));
const hurdle=(id:string,z:number,height=.20):NonNullable<NonNullable<StudyPose['apparatus']>['rods']> => [
  {id:id+'-bar',a:v(-.47,height,z),b:v(.47,height,z),radius:.012},
  {id:id+'-left',a:v(-.47,.012,z),b:v(-.47,height,z),radius:.012},
  {id:id+'-right',a:v(.47,.012,z),b:v(.47,height,z),radius:.012},
  {id:id+'-left-base',a:v(-.47,.012,z-.14),b:v(-.47,.012,z+.14),radius:.012},
  {id:id+'-right-base',a:v(.47,.012,z-.14),b:v(.47,.012,z+.14),radius:.012},
];
/** Continuous rebound advances .80 m/cycle through a repeated field of low hurdles. */
export function hurdleFrame(phase:number):JumpFrame {
  const p=norm(phase),t=p*.82,a=flatFeet(),b=flatFeet(v(0,0,.80));
  const land=plant(frame(v(0,.92,-.05),a,.14,.70,.65),a,[-.12,-.12]);
  const bottom=frame(v(0,.73,.016),a,.28,-.35,.50);
  const take=plant(frame(v(0,.99,.08),a,.05,1.85,.35),a,[-.48,-.48]);
  const next=plant(frame(v(0,.92,.75),b,.14,.70,.65),b,[-.12,-.12]);
  let f:JumpFrame;
  const velocity=flightVelocity(take,next,.52),through=v(0,0,.24);
  if(t<.14){
    f=between(land,bottom,t/.14);
    f.hip=hermitePoint(land.hip,bottom.hip,add(velocity,v(0,-9.81*.52,0)),through,t/.14,.14);
    f=plant(f,a,f.pitches);
  } else if(t<.30){
    const u=frac(t,.14,.30);
    f=between(bottom,take,u);
    f.hip=hermitePoint(bottom.hip,take.hip,through,velocity,u,.16);
    f=plant(f,a,f.pitches);
  } else f=contactFlight(take,next,frac(t,.30,.82),.52,.20);
  return f;
}
export const lowHurdleHopsStudy=study('low-hurdle-hops','Low Hurdle Hops','连续低栏跳','双脚连续越过低栏，收腿越过真实障碍后落地接续下一次起跳；镜头跟随向前推进。',p=>{
  const q=norm(p),offset=v(0,0,.80*q),pose=jumpPose(hurdleFrame(q),offset,{yaw:-66,pitch:10,viewBox:'-45 -30 450 405'});
  // Identical far field modules enter/leave beyond the crop; no visible hurdle travels in world space.
  pose.apparatus={rods:[-3,-2,-1,0,1,2,3].flatMap((n,i)=>hurdle('hurdle-'+i,.39+.80*n-offset.z))};return pose;
},keys([[0,'双脚接地'],[.17,'连续缓冲'],[.37,'向前蹬伸'],[.64,'收腿越栏'],[.91,'伸腿准备接地']]),820);

export function lateralHurdleFrame(phase:number):JumpFrame {
  const p=norm(phase),first=p<.5,q=(p*2)%1,t=q*.84,from=first?-.43:.43,to=-from;
  const a=flatFeet(v(from,0,0),.13),b=flatFeet(v(to,0,0),.13);
  const land=plant(frame(v(from,.92,0),a,.12,.55,.7),a,[-.12,-.12]),low=frame(v(from+Math.sign(from)*.080,.72,-.10),a,.28,-.35,.5);
  const take=plant(frame(v(from,.99,0),a,.05,1.75,.35),a,[-.48,-.48]);
  const next=plant(frame(v(to,.92,0),b,.12,.55,.7),b,[-.12,-.12]);let f:JumpFrame;
  const velocity=flightVelocity(take,next,.53),still=v(0,0,0);
  if(t<.14){
    f=between(land,low,t/.14);
    f.hip=hermitePoint(land.hip,low.hip,v(-velocity.x,velocity.y-9.81*.53,0),still,t/.14,.14);
    f=plant(f,a,f.pitches);
  } else if(t<.31){
    const u=frac(t,.14,.31);
    f=between(low,take,u);
    f.hip=hermitePoint(low.hip,take.hip,still,velocity,u,.17);
    f=plant(f,a,f.pitches);
  } else f=contactFlight(take,next,frac(t,.31,.84),.53,.19);
  return f;
}
export const lateralHurdleHopsStudy=study('lateral-hurdle-hops','Lateral Hurdle Hops','双脚侧向越栏跳','身体保持朝前，双脚侧向越过低栏，落地后接续反向越栏；与低幅跳线区分。',p=>{const pose=jumpPose(lateralHurdleFrame(p),v(0,0,0),{yaw:18,pitch:10,viewBox:'-45 -30 450 405'});pose.apparatus={rods:hurdle('hurdle',0,.20).map(r=>({...r,a:v(r.a.z,r.a.y,r.a.x),b:v(r.b.z,r.b.y,r.b.x)}))};return pose;},keys([[0,'左侧接地'],[.18,'蹬地'],[.34,'侧向越栏'],[.50,'右侧接地'],[.84,'反向越栏']]),1680);
export const reactivePlyometricStudies=[lowHurdleHopsStudy,lateralHurdleHopsStudy] as const;
