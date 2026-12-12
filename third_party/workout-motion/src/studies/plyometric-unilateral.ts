import { contactFlight } from './plyometric320-common.js';
import { add, mul, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { study } from './expansion-common.js';
import { absorb, between, flatFeet, flightVelocity, frac, frame, hermitePoint, jumpPose, launch, norm, plant } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
const keys=(a:readonly (readonly [number,string])[])=>a.map(([phase,label])=>({phase,label}));

export function hopStick(phase:number,lateral:boolean):{f:JumpFrame;offset:Vec3} {
  const p=norm(phase),t=p*2.30,travel=lateral?v(.43,0,0):v(0,0,.58);
  const a=flatFeet(v(.17,0,0)), b=a.map(x=>add(x,travel)) as [Vec3,Vec3];
  const center=v(-.012,0,0), stand=frame(add(center,v(0,.925,0)),a,.04,.22,.6),low=frame(add(center,v(0,.73,-.12)),a,.25,-.30,.6);
  const take=plant(frame(add(center,v(lateral?.10:0,.98,lateral?0:.035)),a,.06,1.15,.5),a,[-.48,-.48]);
  const touch=plant(frame(add(add(center,travel),v(lateral?-.025:0,.89,lateral?0:-.04)),b,.15,.45,.65),b,[-.12,-.12]);
  const bottom=frame(add(add(center,travel),v(0,.73,-.10)),b,.25,.15,.7),end=frame(add(stand.hip,travel),b,.04,.22,.6);
  const velocity=flightVelocity(take,touch,.44);let f:JumpFrame;
  if(t<.34)f=between(stand,low,t/.34);
  else if(t<.57)f=launch(low,take,frac(t,.34,.57),.23,velocity,a);
  else if(t<1.01)f=contactFlight(take,touch,frac(t,.57,1.01),.44,.08);
  else if(t<1.23)f=absorb(touch,bottom,frac(t,1.01,1.23),.22,add(velocity,v(0,-9.81*.44,0)),b);
  else f=between(bottom,end,frac(t,1.23,1.85));
  f.ankles[1]=add(f.hip,v(.14,-.48,-.17));f.pitches[1]=.30;
  return {f,offset:mul(travel,p)};
}
export const forwardHopStickStudy=study('single-leg-forward-hop-and-stick','Single-leg Forward Hop and Stick','单腿前跳定住','同一只脚向前起跳并落地停稳，另一只脚保持悬空；随行镜头保留前向位移。',p=>{const {f,offset}=hopStick(p,false);return jumpPose(f,offset);},keys([[0,'单脚准备'],[.15,'屈髋蓄力'],[.25,'单脚离地'],[.35,'向前腾空'],[.44,'同脚落地'],[.67,'单脚定住']]),2300);
export const lateralHopStickStudy=study('single-leg-lateral-hop-and-stick','Single-leg Lateral Hop and Stick','单腿侧跳定住','同一只脚侧向蹬出、同脚接地并停稳；与左右脚交替接替的侧向跨跳区分。',p=>{const {f,offset}=hopStick(p,true);return jumpPose(f,offset,{yaw:18,pitch:10,viewBox:'-30 -15 410 380'});},keys([[0,'单脚准备'],[.15,'侧向蓄力'],[.25,'侧向蹬出'],[.35,'侧移腾空'],[.44,'同脚接地'],[.67,'保持平衡']]),2300);

/** Two alternating bounds advance 1.70 m per complete cycle. */
export function boundsFrame(phase:number):{f:JumpFrame;offset:Vec3} {
  const p=norm(phase),half=p<.5?0:1,q=(p*2)%1,t=q*.82,side=half,other=1-side,z=half*.85;
  const feet=(support:number,at:number):[Vec3,Vec3]=>{const a:[Vec3,Vec3]=[v(-.12,.35,at-.42),v(.12,.35,at-.42)];a[support]=v(support===0?-.12:.12,.07,at);return a;};
  const a=feet(side,z),b=feet(other,z+.85);
  const start=plant(frame(v(0,.90,z-.08),a,.06,.3,.9),a,side===0?[-.12,0]:[0,-.12]);
  const low=frame(v(0,.78,z+.005),a,.20,.1,.9);
  const take=plant(frame(v(0,.985,z+.12),a,.06,.5,.85),a,side===0?[-.48,0]:[0,-.48]);
  take.ankles[other]=v(other===0?-.12:.12,.46,z+.43);
  const land=plant(frame(v(0,.90,z+.77),b,.06,.3,.9),b,other===0?[-.12,0]:[0,-.12]);
  let f:JumpFrame;
  const velocity=flightVelocity(take,land,.48),through=v(0,0,.35);
  if(t<.34){
    const loading=t<.14, u=loading?t/.14:frac(t,.14,.34);
    f=loading?between(start,low,u):between(low,take,u);
    f.hip=loading
      ?hermitePoint(start.hip,low.hip,add(velocity,v(0,-9.81*.48,0)),through,u,.14)
      :hermitePoint(low.hip,take.hip,through,velocity,u,.20);
    f.ankles[side]=plant(f,a,f.pitches).ankles[side];
  }
  else f=contactFlight(take,land,frac(t,.34,.82),.48,.05);
  const front=(half===0?1:-1)*Math.cos(Math.PI*q), swing=.75*front;
  f.arms=[.35-swing,.35+swing];
  return {f,offset:v(0,0,1.70*p)};
}
export const alternatingBoundsStudy=study('alternating-bounds','Alternating Bounds','交替跨步跳','左右脚交替蹬地跨出长步，摆动腿向前驱动；每次落在另一只脚上继续推进。',p=>{const {f,offset}=boundsFrame(p);return jumpPose(f,offset,{yaw:-68,pitch:8,viewBox:'-25 -25 425 390'});},keys([[0,'左脚接地'],[.21,'左脚蹬出'],[.36,'跨步腾空'],[.50,'右脚接地'],[.71,'右脚蹬出'],[.86,'交替腾空']]),1640);

/** Step-hop rhythm: the hop lands on its takeoff foot before the next walking transfer. */
export function skipFrame(phase:number):{f:JumpFrame;offset:Vec3} {
  const p=norm(phase),half=p<.5?0:1,q=(p*2)%1,t=q*1.05,side=half,other=1-side,z=half*.70;
  const ankle=(i:number,y:number,z:number)=>v(i===0?-.12:.12,y,z);
  const a:[Vec3,Vec3]=[ankle(0,.36,z-.30),ankle(1,.36,z-.30)];a[side]=ankle(side,.07,z);
  const start=frame(v(0,.90,z-.05),a,.04,.3,.95),take=plant(frame(v(0,.99,z+.08),a,.025,.55,.85),a,side===0?[-.48,0]:[0,-.48]);
  take.ankles[other]=ankle(other,.52,z+.43);
  const b:[Vec3,Vec3]=[ankle(0,.32,z+.55),ankle(1,.32,z+.55)];b[side]=ankle(side,.07,z+.30);
  const land=plant(frame(v(0,.90,z+.25),b,.04,.4,.9),b,side===0?[-.12,0]:[0,-.12]);
  const transferFeet:[Vec3,Vec3]=[ankle(0,.07,z+.70),ankle(1,.07,z+.70)];transferFeet[side]=ankle(side,.07,z+.30);
  const transfer=frame(v(0,.82,z+.45),transferFeet,.07,.3,.9);
  const endFeet:[Vec3,Vec3]=[ankle(0,.36,z+.40),ankle(1,.36,z+.40)];endFeet[other]=ankle(other,.07,z+.70);
  const end=frame(v(0,.90,z+.65),endFeet,.04,.3,.95);
  let f:JumpFrame;
  const velocity=flightVelocity(take,land,.42),stride=v(0,0,.76),loading=v(0,0,.89);
  if(t<.20){
    f=between(start,take,t/.20);
    f.hip=hermitePoint(start.hip,take.hip,stride,velocity,t/.20,.20);
    f.ankles[side]=plant(f,a,f.pitches).ankles[side];
  } else if(t<.62)f=contactFlight(take,land,frac(t,.20,.62),.42,.03);
  else if(t<.85){
    const u=frac(t,.62,.85);
    f=between(land,transfer,u);
    f.hip=hermitePoint(land.hip,transfer.hip,add(velocity,v(0,-9.81*.42,0)),loading,u,.23);
    f.ankles[side]=plant(f,transferFeet,f.pitches).ankles[side];
  } else {
    const u=frac(t,.85,1.05);
    f=between(transfer,end,u);
    f.hip=hermitePoint(transfer.hip,end.hip,loading,stride,u,.20);
    f.ankles[other]=endFeet[other];
  }
  const dir=half===0?1:-1;f.arms=[.3-dir*.65*Math.cos(Math.PI*q),.3+dir*.65*Math.cos(Math.PI*q)];
  return {f,offset:v(0,0,1.40*p)};
}
export const powerSkipStudy=study('power-skip','Power Skip','高抬腿跨跳','迈步后以同一只脚蹬跳并接回，再换脚迈步；抬膝、摆臂与跳步节奏配合。',p=>{const {f,offset}=skipFrame(p);return jumpPose(f,offset,{yaw:-65,pitch:9,viewBox:'-25 -30 425 395'});},keys([[0,'左脚迈入'],[.10,'同脚蹬跳'],[.20,'抬膝腾空'],[.30,'同脚接回'],[.50,'右脚迈入'],[.70,'右侧抬膝']]),2100);

export const unilateralPlyometricStudies=[forwardHopStickStudy,lateralHopStickStudy,alternatingBoundsStudy,powerSkipStudy] as const;
