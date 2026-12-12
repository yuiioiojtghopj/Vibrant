import { add, blend, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { study } from './expansion-common.js';
import { absorb, between, flatFeet, flightVelocity, frac, frame, hermite, jumpPose, launch, norm, plant, smooth } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
import { contactFlight, openJumpArms } from './plyometric320-common.js';
import { rod } from './machine-common.js';

const runEnd=1.73;
const steps=[{side:0,lift:0,land:.40,z:.45},{side:1,lift:.32,land:.72,z:.85},{side:0,lift:.65,land:1.00,z:1.25},{side:1,lift:.94,land:1.28,z:1.65},{side:0,lift:1.28,land:1.73,z:1.65}] as const;
const flights=[{a:.32,b:.40},{a:.65,b:.72},{a:.94,b:1.00}];
function runningZ(t:number):number {
 const position=(s:number)=>1.65*smooth(s/runEnd);let before=0,speed=0;
 for(let i=0;i<=flights.length;i++){const air=flights[i],end=air?.a??runEnd,nextSpeed=air?(position(air.b)-position(air.a))/(air.b-air.a):0;
  if(t<=end)return hermite(position(before),position(end),speed,nextSpeed,(t-before)/(end-before),end-before);
  if(air&&t<=air.b)return position(air.a)+nextSpeed*(t-air.a);
  if(air){before=air.b;speed=nextSpeed;}
 }return position(runEnd);
}
/** Four accelerated running steps followed by a separate closing recovery step. */
export function shortAcceleration340(seconds:number):JumpFrame {
 const t=Math.max(0,Math.min(runEnd,seconds)),feet:[Vec3,Vec3]=flatFeet(v(0,0,.05));
 for(const step of steps){if(t<=step.lift)continue;const from=feet[step.side],to=v(step.side===0?-.17:.17,.07,step.z),q=frac(t,step.lift,step.land);feet[step.side]=blend(from,to,smooth(q));feet[step.side].y+=.15*Math.sin(Math.PI*q)**2;}
 let hipY=.82,previousEnd=0,previousVelocity=0,startHeight=.78;
 for(let i=0;i<=flights.length;i++){
  const air=flights[i],end=air?.a??runEnd,endHeight=air?.82:.925,duration=end-previousEnd;
  if(t<=end){hipY=hermite(startHeight,endHeight,previousVelocity,air?9.81*(air.b-air.a)/2:0,(t-previousEnd)/duration,duration);break;}
  if(air&&t<=air.b){const elapsed=t-air.a,span=air.b-air.a;hipY=.82+9.81*span*elapsed/2-9.81*elapsed*elapsed/2;break;}
  if(air){previousEnd=air.b;previousVelocity=-9.81*(air.b-air.a)/2;startHeight=.82;}
 }
 const q=t/runEnd,rootZ=runningZ(t),f=frame(v(0,hipY,rootZ),feet,.28*(1-smooth(q))+.025*smooth(q),.25*(1-smooth(q))+.08*smooth(q),.65*(1-smooth(q))+.25*smooth(q));
 const swing=.60*Math.sin(Math.PI*q)**2*Math.sin(t*2*Math.PI/.60);f.arms=[f.arms[0]+swing,f.arms[1]-swing];f.elbows=[f.elbows[0]+.55*Math.sin(Math.PI*q)**2,f.elbows[1]+.55*Math.sin(Math.PI*q)**2];return f;
}
export const hurdleHopToSprintStudy=study('hurdle-hop-to-sprint','Hurdle Hop to Sprint','越栏跳接加速','双脚跳过低栏，落地屈髋吸收后接交替跑步加速；完成短段加速后收步，再进入下一次低栏起跳。',phase=>{
 const p=norm(phase),t=p*3.15,floor=flatFeet(),far=flatFeet(v(0,0,.65)),start=frame(),low=frame(v(0,.70,-.12),floor,.30,-.4,.5),take=plant(frame(v(0,.995,.035),floor,.05,1.60,.40),floor,[-.48,-.48]),land=plant(frame(v(0,.91,.60),far,.15,.55,.6),far,[-.12,-.12]),bottom=frame(v(0,.78,.60),far,.28,.25,.65),velocity=flightVelocity(take,land,.50);let f:JumpFrame;
 if(t<.25)f=between(start,low,t/.25);else if(t<.45)f=launch(low,take,frac(t,.25,.45),.20,velocity,floor);else if(t<.95)f=contactFlight(take,land,frac(t,.45,.95),.50,.12);else if(t<1.15)f=absorb(land,bottom,frac(t,.95,1.15),.20,add(velocity,v(0,-9.81*.50,0)),far);else {f=shortAcceleration340(t-1.15);f.hip.z+=.60;for(const ankle of f.ankles)ankle.z+=.60;}
 const offset=v(0,0,2.25*p),out=openJumpArms(jumpPose(f,offset,{yaw:-66,pitch:11,viewBox:'5 -30 435 405'}));
 out.apparatus={rods:[-3,-2,-1,0,1,2,3].flatMap((k,i)=>{const z=.30+2.25*k-offset.z;return [rod(`hurdle-${i}-bar`,v(-.37,.18,z),v(.37,.18,z),.01),rod(`hurdle-${i}-left`,v(-.37,.01,z),v(-.37,.18,z),.01),rod(`hurdle-${i}-right`,v(.37,.01,z),v(.37,.18,z),.01),rod(`hurdle-${i}-left-base`,v(-.37,.01,z-.12),v(-.37,.01,z+.12),.01),rod(`hurdle-${i}-right-base`,v(.37,.01,z-.12),v(.37,.01,z+.12),.01)];})};return out;
},[{phase:0,label:'栏前准备'},{phase:.25/3.15,label:'下沉蓄力'},{phase:.45/3.15,label:'双脚离地'},{phase:.70/3.15,label:'越过低栏'},{phase:1.15/3.15,label:'落地转入加速'},{phase:1.87/3.15,label:'交替跑步加速'},{phase:2.88/3.15,label:'收步准备下一次'}],3150);
