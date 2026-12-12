import { contactFlight } from './plyometric320-common.js';
import { add, v } from './rig.js';
import { study } from './expansion-common.js';
import { absorb, ballistic, between, flatFeet, flightVelocity, frac, frame, hermite, jumpPose, launch, mix, norm, plant, smooth } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';

const marks=(items:readonly (readonly [number,string])[])=>items.map(([phase,label])=>({phase,label}));
const flats=flatFeet();

export const snapDownStudy=study('snap-down','Snap Down','快速下沉定住','从伸展准备姿态快速屈髋屈膝落至稳定半蹲；没有跳箱或落地反弹。',phase=>{
  const t=norm(phase)*2.8, start=frame(), tall=plant(frame(v(0,.995,0),flats,0,2.65,.18),flats,[-.48,-.48]);
  const down=frame(v(0,.64,-.19),flats,.40,.38,.55);
  const f=t<.55?plant(between(start,tall,t/.55),flats,[-.48*smooth(t/.55),-.48*smooth(t/.55)]):t<.80?plant(between(tall,down,frac(t,.55,.8)),flats,[-.48*(1-smooth(frac(t,.55,.8))),-.48*(1-smooth(frac(t,.55,.8)))]):t<1.65?down:t<2.55?between(down,start,frac(t,1.65,2.55)):start;
  return jumpPose(f);
},marks([[0,'直立准备'],[.19,'踮脚伸展'],[.29,'快速下沉'],[.50,'半蹲定住'],[.90,'起立复位']]),2800);

/** One low elastic bounce: ground .16 s, flight .28 s; shallow knees and articulated ankles. */
export function pogoFrame(phase:number,single=false):JumpFrame {
  const t=norm(phase)*.44;
  const feet=single?flatFeet(v(.07,0,0),.07):flats;
  const center=single?v(-.012,0,0):v(0,0,0);
  const top=plant(frame(add(center,v(0,.99,.012)),feet,.015,.18,.65),feet,[-.5,-.5]);
  let f:JumpFrame;
  if(t<.16) {
    // Each half of the contact joins the flight speed to a stationary low point.
    const q=Math.min(t,.16-t)/.08;
    const dip=smooth(q), compression=hermite(0,1,9.81*.14/.09,0,q,.08);
    f=plant({...top,hip:v(top.hip.x,mix(.99,.90,compression),mix(.012,-.008,dip)),arms:[mix(.18,.08,dip),mix(.18,.08,dip)]},feet,[-.5*(1-dip),-.5*(1-dip)]);
  } else f=contactFlight(top,top,frac(t,.16,.44),.28,.012);
  if(single) {
    f.ankles[1]=add(f.hip,v(.13,-.49,-.18)); f.pitches[1]=.25;
    f.arms=[.12,.30];
  }
  return f;
}
export const pogoJumpStudy=study('pogo-jump','Pogo Jump','双脚踝跳','双脚同步低幅弹起，踝关节连续滚动，膝髋只作小幅缓冲。',p=>jumpPose(pogoFrame(p)),marks([[0,'前掌接地'],[.18,'小幅缓冲'],[.36,'踝部蹬伸'],[.68,'低幅腾空']]),440);

/** Distinct start strategy; the suspended squat has no second countermovement. */
export function verticalFrame(phase:number,kind:'paused'|'cmj'|'tuck'):JumpFrame {
  const paused=kind==='paused', tuck=kind==='tuck', p=norm(phase);
  const crouch=frame(v(0,.64,-.19),flats,.38,-.62,.28), stand=frame();
  const takeoff=plant(frame(v(0,.995,.015),flats,.055,2.12,.27),flats,[-.48,-.48]);
  const touch=plant(frame(v(0,.915,.015),flats,.16,.75,.60),flats,[-.12,-.12]);
  const compressed=frame(v(0,.64,-.16),flats,.38,.25,.60);
  const air=tuck?.64:.51, total=paused?2.35:tuck?2.30:2.12;
  const t=p*total, driveStart=paused?.42:.36, flightStart=driveStart+.23, flightEnd=flightStart+air, absorbEnd=flightEnd+.20;
  const velocity=flightVelocity(takeoff,touch,air);
  if(t<driveStart) return paused?crouch:between(stand,crouch,t/driveStart);
  if(t<flightStart) return launch(crouch,takeoff,frac(t,driveStart,flightStart),.23,velocity,flats);
  if(t<flightEnd) {
    const q=frac(t,flightStart,flightEnd), f=ballistic(takeoff,touch,q,air,tuck?.36:.09);
    if(tuck) { const bend=Math.sin(Math.PI*q)**2; f.arms=[mix(f.arms[0],1.15,bend),mix(f.arms[1],1.15,bend)]; f.elbows=[mix(f.elbows[0],.65,bend),mix(f.elbows[1],.65,bend)]; for(const a of f.ankles)a.z+=.11*bend; }
    return f;
  }
  if(t<absorbEnd) return absorb(touch,compressed,frac(t,flightEnd,absorbEnd),.20,add(velocity,v(0,-9.81*air,0)),flats);
  return between(compressed,paused?crouch:stand,frac(t,absorbEnd,total-.15));
}
export const pausedSquatJumpStudy=study('paused-squat-jump','Paused Squat Jump','静止半蹲跳','在半蹲姿态明显停住后直接蹬地起跳，落地缓冲并回到半蹲准备。',p=>jumpPose(verticalFrame(p,'paused')),marks([[0,'半蹲静止'],[.18,'直接蹬伸'],[.36,'腾空'],[.50,'落地'],[.60,'屈髋屈膝缓冲']]),2350);
export const countermovementJumpStudy=study('countermovement-jump','Countermovement Jump','反向预蹲纵跳','从站立快速预蹲并立即反向蹬伸，摆臂起跳后双脚落地缓冲。',p=>jumpPose(verticalFrame(p,'cmj')),marks([[0,'直立准备'],[.17,'预蹲反向'],[.28,'离地'],[.40,'腾空'],[.52,'双脚落地'],[.61,'落地缓冲']]),2120);
export const tuckJumpStudy=study('tuck-jump','Tuck Jump','屈膝收腿跳','先蹬地腾空再抬膝收腿；落地前重新伸腿，双脚接地后缓冲站稳。',p=>jumpPose(verticalFrame(p,'tuck')),marks([[0,'准备'],[.16,'屈髋预摆'],[.26,'蹬地离地'],[.40,'腾空收膝'],[.54,'伸腿接地'],[.63,'缓冲']]),2300);

export const basicPlyometricStudies=[snapDownStudy,pogoJumpStudy,pausedSquatJumpStudy,countermovementJumpStudy,tuckJumpStudy] as const;
