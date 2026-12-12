import { contactFlight } from './plyometric320-common.js';
import { add, blend, sub, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { study } from './expansion-common.js';
import { absorb, ballistic, between, flatFeet, flightVelocity, frac, frame, hermitePoint, jumpPose, launch, norm, plant, smooth, turn } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
import { hurdleFrame } from './plyometric-reactive.js';
const keys=(a:readonly (readonly [number,string])[])=>a.map(([phase,label])=>({phase,label}));

function stepFrame(a:JumpFrame,b:JumpFrame,q:number,moving:0|1,lift=.10):JumpFrame {
  const f=between(a,b,q), support=moving===0?1:0;
  f.ankles[moving]=blend(a.ankles[moving],b.ankles[moving],smooth(q));
  f.ankles[moving].y+=lift*Math.sin(Math.PI*q)**2;
  f.ankles[support]=a.ankles[support];
  return f;
}
// The transfer onto and off the supporting leg takes place in double stance.
// On a stair, lift before crossing the edge and lower only after clearing it.
export function recoveryStep(a:JumpFrame,b:JumpFrame,q:number,moving:0|1,
  mode:'walk'|'up'|'down'|'offBox'|'collect'|'startRun'='walk'):JumpFrame {
  const support=1-moving, from=a.ankles[moving], to=b.ankles[moving];
  const begin=mode==='offBox'?0:.24, end=mode==='collect'||mode==='startRun'?1:.76;
  const swing=frac(q,begin,end), f=between(a,b,q), u=smooth(swing);
  const vertical=mode==='up'?smooth(frac(swing,0,.48)):
    mode==='down'||mode==='offBox'?smooth(frac(swing,.57,1)):u;
  const foot=blend(from,to,u);
  foot.y=from.y+(to.y-from.y)*vertical+.105*Math.sin(Math.PI*swing)**2;
  f.ankles[moving]=foot;
  f.pitches[moving]=a.pitches[moving]*(1-u)+b.pitches[moving]*u;
  f.ankles[support]=a.ankles[support];
  const shiftIn=begin?smooth(q/begin):smooth(q/.28);
  const shiftOut=end<1?smooth((1-q)/(1-end)):smooth((1-q)/.32);
  const weight=shiftIn*shiftOut;
  const stance=a.ankles[support].x+(moving===0?-.014:.014);
  f.hip.x+=(stance-f.hip.x)*weight;
  f.hip.y-=weight*(mode==='offBox'?.086:mode==='down'?.068:mode==='up'?.077:.043);
  return f;
}
/** Fixed 25 cm platform. Recovery uses actual footsteps and an individually lifted step-up. */
export function dropFrame(phase:number,rebound=false,transfer=false):JumpFrame {
  const t=norm(phase)*(rebound?5.90:4.94),high=flatFeet(v(0,.25,-.40)),floor=flatFeet(v(0,0,.25));
  const start=frame(v(0,1.175,-.40),high);
  const lead=frame(v(transfer?.145:0,1.10,-.21),[v(-.17,.34,.06),high[1]],.07,.1,.4);
  const release=plant(frame(v(transfer?.074:0,1.10,-.12),[lead.ankles[0],high[1]],.07,.25,.45),[lead.ankles[0],high[1]],[0,-.65]);
  const touch=plant(frame(v(0,1.10-9.81*.22*.22/2,.22),floor,.20,.45,.60),floor,[-.12,-.12]);
  const incoming=v((touch.hip.x-release.hip.x)/.22,-9.81*.22,(touch.hip.z-release.hip.z)/.22);
  const low=frame(v(0,rebound?.71:.62,.26),floor,.38,.1,.65);
  const loaded=transfer?frame(v(.145,1.14,-.40),high):start;
  if(t<.30)return transfer?between(start,loaded,t/.30):start;
  if(t<.80)return stepFrame(loaded,lead,frac(t,.30,.80),0,.08);
  if(t<1.02){
    const q=frac(t,.80,1.02),f=between(lead,release,q);
    // A monotone roll off the edge, with the same speed as the ensuing drop.
    if(transfer)f.hip.x=hermitePoint(lead.hip,release.hip,v(0,0,0),incoming,q,.22).x;
    const distance=release.hip.z-lead.hip.z;
    if(q<1-1e-12)f.hip.z=lead.hip.z+distance*q**(.22*incoming.z/distance);
    f.ankles[1]=plant(f,high,[0,f.pitches[1]]).ankles[1];
    return f;
  }
  if(t<1.24)return contactFlight(release,touch,frac(t,1.02,1.24),.22,0);
  const absorbDuration=rebound?.12:.20;
  if(t<1.24+absorbDuration)return absorb(touch,low,frac(t,1.24,1.24+absorbDuration),absorbDuration,incoming,floor);
  let time=t-(1.24+absorbDuration), bottom=low;
  if(rebound){
    const take=plant(frame(v(0,.995,.25),floor,.045,2.05,.3),floor,[-.48,-.48]);
    const land=plant(frame(v(0,.915,.25),floor,.16,.65,.6),floor,[-.12,-.12]);
    const end=frame(v(0,.64,.20),floor,.38,.15,.6),velocity=flightVelocity(take,land,.50);
    if(time<.18)return launch(low,take,time/.18,.18,velocity,floor);
    if(time<.68)return contactFlight(take,land,frac(time,.18,.68),.50,.08);
    if(time<.88)return absorb(land,end,frac(time,.68,.88),.20,add(velocity,v(0,-9.81*.50,0)),floor);
    time-=.88;bottom=end;
  }
  const standing=frame(v(0,.925,.25),floor);
  const backLeft=frame(v(0,.90,.11),[v(-.17,.07,-.03),floor[1]],.07,.1,.4);
  const backFeet=flatFeet(v(0,0,-.03)),backBoth=frame(v(0,.925,-.03),backFeet);
  const oneUp=frame(v(0,.92,-.20),[high[0],backFeet[1]],.12,.1,.4);
  if(time<.55)return between(bottom,standing,time/.55);
  if(time<.80)return standing;
  if(time<1.25)return transfer?recoveryStep(standing,backLeft,frac(time,.80,1.25),0,'walk'):stepFrame(standing,backLeft,frac(time,.80,1.25),0,.09);
  if(time<1.70)return transfer?recoveryStep(backLeft,backBoth,frac(time,1.25,1.70),1,'walk'):stepFrame(backLeft,backBoth,frac(time,1.25,1.70),1,.09);
  if(time<2.35)return transfer?recoveryStep(backBoth,oneUp,frac(time,1.70,2.35),0,'up'):stepFrame(backBoth,oneUp,frac(time,1.70,2.35),0,.25);
  if(time<3.05)return transfer?recoveryStep(oneUp,start,frac(time,2.35,3.05),1,'up'):stepFrame(oneUp,start,frac(time,2.35,3.05),1,.25);
  return start;
}
function dropPose(p:number,rebound:boolean){const pose=jumpPose(dropFrame(p,rebound,true),v(0,0,0),{yaw:-61,pitch:10,viewBox:'-45 -35 440 410'});pose.boxes=[{id:'drop-platform',center:v(0,0,-.48),width:.66,depth:.54,height:.25}];return pose;}
export const dropLandingStudy=study('drop-landing','Drop Landing','下台落地定住','从低台迈下，不向上蹬跳；双脚着地屈髋屈膝吸收并停住，再逐步回到台上。',p=>dropPose(p,false),keys([[0,'台上准备'],[.16,'迈离台沿'],[.23,'自然下落'],[.25,'双脚接地'],[.29,'落地定住'],[.77,'迈步回台']]),4940);
export const depthJumpStudy=study('depth-jump','Depth Jump','下落反弹纵跳','从低台迈下，地面短暂缓冲后向上反弹，再回到地面；不反弹到第二个箱上。',p=>dropPose(p,true),keys([[0,'台上准备'],[.17,'离台下落'],[.21,'第一次接地'],[.26,'反弹离地'],[.30,'垂直腾空'],[.35,'再次落地']]),5900);

export function quarterFrame(phase:number):JumpFrame {
  const p=norm(phase),half=p<.5?0:1,q=(p*2)%1,t=q*1.85,from=half===0?0:Math.PI/2,to=half===0?Math.PI/2:0;
  const a=flatFeet(v(0,0,0),.17,from),b=flatFeet(v(0,0,0),.17,to);
  const orient=(f:JumpFrame,h:number):JumpFrame=>({...f,heading:h,footHeadings:[h,h]});
  const stand=orient(frame(v(0,.925,0),a),from),low=orient(frame(turn(v(0,.65,-.15),from),a,.32,-.55,.3),from);
  const take=plant(orient(frame(turn(v(0,.99,.01),from),a,.05,1.95,.35),from),a,[-.48,-.48]);
  const land=plant(orient(frame(turn(v(0,.91,0),to),b,.16,.65,.6),to),b,[-.12,-.12]);
  const bottom=orient(frame(turn(v(0,.67,-.13),to),b,.32,.15,.6),to),end=orient(frame(v(0,.925,0),b),to),velocity=flightVelocity(take,land,.48);
  if(t<.30)return between(stand,low,t/.30);
  if(t<.51)return launch(low,take,frac(t,.30,.51),.21,velocity,a);
  if(t<.99){const q=frac(t,.51,.99),f=ballistic(take,land,q,.48,.08),h=from+(to-from)*smooth(q);
    f.heading=h;f.footHeadings=[h,h];
    f.ankles=[0,1].map(i=>add(f.hip,turn(blend(turn(sub(take.ankles[i],take.hip),-from),turn(sub(land.ankles[i],land.hip),-to),smooth(q)),h))) as [Vec3,Vec3];for(const a of f.ankles)a.y+=.08*Math.sin(Math.PI*q)**2;return f;
  }
  if(t<1.19)return absorb(land,bottom,frac(t,.99,1.19),.20,add(velocity,v(0,-9.81*.48,0)),b);
  return between(bottom,end,frac(t,1.19,1.70));
}
export const quarterTurnJumpStudy=study('quarter-turn-jump','Quarter-turn Jump','90度转体跳','双脚蹬离地面后身体与脚一起转过90度，落地停稳；下一次在空中转回。',p=>jumpPose(quarterFrame(p),v(0,0,0),{yaw:-35,pitch:10,viewBox:'-25 -20 405 385'}),keys([[0,'朝前准备'],[.14,'离地'],[.21,'空中转向'],[.27,'转向后落地'],[.50,'侧向准备'],[.77,'转回后落地']]),3700);

export const repeatedBroadJumpsStudy=study('repeated-broad-jumps','Repeated Broad Jumps','连续立定跳远','双脚落地后以短暂屈髋屈膝接续向前跳，不在两跳间站直停顿；镜头持续跟随。',p=>{
  const q=norm(p),f=hurdleFrame(q); // Rebound contact is shared, while the airborne leg action remains untucked.
  const t=q*.82;if(t>.30){const a=flatFeet(),b=flatFeet(v(0,0,.80));const take=plant(frame(v(0,.99,.08),a,.05,1.85,.35),a,[-.48,-.48]);const next=plant(frame(v(0,.92,.75),b,.14,.70,.65),b,[-.12,-.12]);return jumpPose(contactFlight(take,next,frac(t,.30,.82),.52,.07),v(0,0,.80*q),{yaw:-66,pitch:9,viewBox:'-30 -25 430 390'});}return jumpPose(f,v(0,0,.80*q),{yaw:-66,pitch:9,viewBox:'-30 -25 430 390'});
},keys([[0,'双脚接回'],[.17,'连续屈髋缓冲'],[.37,'再次向前蹬伸'],[.64,'向前腾空'],[.92,'准备下一次接地']]),820);

function runStep(q:number,side:0|1,z:number):JumpFrame {
  const other=1-side,a:[Vec3,Vec3]=[v(-.12,.35,z-.35),v(.12,.35,z-.35)];a[side]=v(side===0?-.12:.12,.07,z);
  const b:[Vec3,Vec3]=[v(-.12,.35,z+.05),v(.12,.35,z+.05)];b[other]=v(other===0?-.12:.12,.07,z+.40);
  const lateral=side===0?-1:1;
  const start=plant(frame(v(side===0?-.106:.048,.90,z-.05),a,.06,.3,.9),a,side===0?[-.12,0]:[0,-.12]);
  const low=frame(v(lateral*.080,.84,z),a,.12,.2,.9),take=plant(frame(v(lateral*.048,.97,z+.10),a,.08,.45,.85),a,side===0?[-.48,0]:[0,-.48]);take.ankles[other]=v(other===0?-.12:.12,.40,z+.32);
  const land=plant(frame(v(-lateral*.048,.90,z+.35),b,.06,.3,.9),b,other===0?[-.12,0]:[0,-.12]);
  const t=q*.42,velocity=flightVelocity(take,land,.20),stride=v(0,0,.52);
  let f:JumpFrame;
  if(t<.10){
    const incoming=side===0?v(0,0,0):v(-velocity.x,velocity.y-9.81*.20,velocity.z);
    f=between(start,low,t/.10);
    f.hip=hermitePoint(start.hip,low.hip,incoming,stride,t/.10,.10);
    f.ankles[side]=plant(f,a,f.pitches).ankles[side];
  } else if(t<.22){
    const u=frac(t,.10,.22);
    f=between(low,take,u);
    f.hip=hermitePoint(low.hip,take.hip,stride,velocity,u,.12);
    f.ankles[side]=plant(f,a,f.pitches).ankles[side];
  } else f=contactFlight(take,land,frac(t,.22,.42),.20,.015);
  const sign=side===0?1:-1;f.arms=[.3-sign*.65*Math.cos(Math.PI*q),.3+sign*.65*Math.cos(Math.PI*q)];return f;
}
export function approachFrame(phase:number,single:boolean):{f:JumpFrame;offset:Vec3} {
  const p=norm(phase),t=p*3.50;let f:JumpFrame;
  if(t<.42)f=runStep(t/.42,0,0);
  else if(t<.84)f=runStep(frac(t,.42,.84),1,.40);
  else {
    const start=runStep(1,1,.40),a:[Vec3,Vec3]=[v(-.12,.07,.80),v(.12,.07,.98)];
    const preload=frame(v(single?-.103:-.033,.73,.88),a,.30,-.55,.4);
    if(single){preload.ankles[1]=v(.12,.42,1.15);preload.arms=[-.35,.9];}
    const take=plant(frame(v(single?-.068:0,.99,.93),a,.06,2.05,.3),a,[-.48,-.48]);
    if(single){take.ankles[1]=v(.12,.54,1.20);take.pitches[1]=.18;take.arms=[.55,1.9];}
    const b:[Vec3,Vec3]=[v(-.15,.07,1.23),v(.15,.07,1.35)];
    const land=plant(frame(v(0,.91,1.25),b,.16,.65,.65),b,[-.12,-.12]);
    const bottom=frame(v(0,.65,1.22),b,.36,.1,.6),standing=frame(v(0,.90,1.29),b,.05,.22,.7);
    const velocity=flightVelocity(take,land,.52);
    if(t<1.10){const q=frac(t,.84,1.10);
      f=between(start,preload,q);
      const arrival=v(-.48,(start.hip.y-.97)/.20-9.81*.10,.25/.20);
      f.hip=hermitePoint(start.hip,preload.hip,arrival,v(0,0,0),q,.26);
      f.ankles[0]=plant(f,a,[f.pitches[0],0]).ankles[0];if(!single){f.ankles[1].y+=.06*Math.sin(Math.PI*frac(t,.84,1.10))**2;}}
    else if(t<1.30){f=launch(preload,take,frac(t,1.10,1.30),.20,velocity,a);if(single){f.ankles[1]=blend(preload.ankles[1],take.ankles[1],smooth(frac(t,1.10,1.30)));f.pitches[1]=.18*smooth(frac(t,1.10,1.30));}}
    else if(t<1.82)f=contactFlight(take,land,frac(t,1.30,1.82),.52,single?.10:.08);
    else if(t<2.02)f=absorb(land,bottom,frac(t,1.82,2.02),.20,add(velocity,v(0,-9.81*.52,0)),b);
    else if(t<2.45)f=between(bottom,standing,frac(t,2.02,2.45));
    else {
      const transfer=frame(v(0,.86,1.43),[v(-.12,.07,1.55),b[1]],.08,.3,.9),end=runStep(0,0,1.55);
      if(t<2.95)f=recoveryStep(standing,transfer,frac(t,2.45,2.95),0);
      else {f=recoveryStep(transfer,end,frac(t,2.95,3.50),1,'startRun');f.ankles[0]=plant(f,[v(-.12,.07,1.55),b[1]],f.pitches).ankles[0];}
    }
  }
  return {f,offset:v(0,0,1.55*p)};
}
export const twoFootApproachJumpStudy=study('two-foot-approach-jump','Two-foot Approach Jump','助跑双脚起跳','以实际交替跑步进入最后两脚着地与下沉，双脚蹬伸起跳，落地后迈步进入下一轮。',p=>{const {f,offset}=approachFrame(p,false);return jumpPose(f,offset,{yaw:-68,pitch:9,viewBox:'-35 -35 440 405'});},keys([[0,'助跑左脚支撑'],[.12,'助跑右脚支撑'],[.31,'双脚制动下沉'],[.37,'双脚蹬离地面'],[.45,'腾空'],[.52,'双脚落地']]),3500);
export const singleLegApproachJumpStudy=study('single-leg-approach-jump','Single-leg Approach Jump','助跑单脚起跳','交替助跑后以一只脚支撑起跳，另一侧摆动腿向前上方驱动，双脚落地吸收。',p=>{const {f,offset}=approachFrame(p,true);return jumpPose(f,offset,{yaw:-68,pitch:9,viewBox:'-35 -35 440 405'});},keys([[0,'助跑左脚支撑'],[.12,'助跑右脚支撑'],[.31,'单脚最后支撑'],[.37,'单脚起跳'],[.45,'摆腿腾空'],[.52,'双脚落地']]),3500);
export const advancedPlyometricStudies=[dropLandingStudy,depthJumpStudy,quarterTurnJumpStudy,repeatedBroadJumpsStudy,twoFootApproachJumpStudy,singleLegApproachJumpStudy] as const;
