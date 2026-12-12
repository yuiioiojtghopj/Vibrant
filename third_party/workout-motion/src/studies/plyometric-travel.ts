import { contactFlight } from './plyometric320-common.js';
import { add, mul, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { study } from './expansion-common.js';
import { absorb, ballistic, between, flatFeet, flightVelocity, frac, frame, hermitePoint, jumpPose, launch, norm, plant } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
import { pogoFrame } from './plyometric-basic.js';
const keys=(a:readonly (readonly [number,string])[])=>a.map(([phase,label])=>({phase,label}));

/** One forward jump with a following camera. The cycle advances .90 m in world Z. */
export function broadFrame(phase:number):{f:JumpFrame;offset:Vec3} {
  const p=norm(phase), total=2.50, t=p*total, distance=.90;
  const startFeet=flatFeet(), endFeet=flatFeet(v(0,0,distance));
  const stand=frame(), down=frame(v(0,.65,-.17),startFeet,.40,-.65,.30);
  const take=plant(frame(v(0,.99,.055),startFeet,.12,1.95,.30),startFeet,[-.48,-.48]);
  const touch=plant(frame(v(0,.87,distance-.08),endFeet,.28,.55,.65),endFeet,[-.14,-.14]);
  const bottom=frame(v(0,.64,distance+.015),endFeet,.43,.1,.6), finish=frame(v(0,.925,distance),endFeet);
  let f:JumpFrame;
  const a=.36,b=a+.23,c=b+.52,d=c+.20,velocity=flightVelocity(take,touch,.52);
  if(t<a)f=between(stand,down,t/a);
  else if(t<b)f=launch(down,take,frac(t,a,b),.23,velocity,startFeet);
  else if(t<c)f=ballistic(take,touch,frac(t,b,c),.52,.13);
  else if(t<d)f=absorb(touch,bottom,frac(t,c,d),.20,add(velocity,v(0,-9.81*.52,0)),endFeet);
  else f=between(bottom,finish,frac(t,d,total-.20));
  return {f,offset:v(0,0,distance*p)};
}
export const standingBroadJumpStudy=study('standing-broad-jump','Standing Broad Jump','立定跳远','双脚摆臂向前跳，双脚落地后停稳；随行镜头保留真实向前位移。',p=>{const {f,offset}=broadFrame(p);return jumpPose(f,offset,{yaw:-64,pitch:8,viewBox:'-20 -20 420 385'});},keys([[0,'双脚准备'],[.14,'屈髋预摆'],[.24,'向前蹬地'],[.34,'向前腾空'],[.44,'双脚落地'],[.52,'缓冲停稳']]),2500);

function boundHalf(q:number,direction:1|-1):JumpFrame {
  const from=-direction*.45,to=direction*.45, support=direction===1?0:1,other=1-support;
  const anklePair=(x:number,side:number):[Vec3,Vec3]=>{const a:[Vec3,Vec3]=[v(x-.10,.36,-.10),v(x+.10,.36,-.10)];a[side]=v(x,.07,0);return a;};
  const start=frame(v(from+direction*.10,.89,0),anklePair(from,support),.12,.25,.7);
  start.pitches[support]=-.12;start.ankles[support]=plant(start,anklePair(from,support),start.pitches).ankles[support];
  const low=frame(v(from+direction*.045,.76,-.07),anklePair(from,support),.22,.2,.7);
  const take=frame(v(from+direction*.22,.96,0),anklePair(from,support),.06,.8,.6);
  take.pitches[support]=-.48;take.ankles[support]=plant(take,anklePair(from,support),take.pitches).ankles[support];
  const land=frame(v(to-direction*.10,.89,0),anklePair(to,other),.12,.25,.7);
  land.pitches[other]=-.12;land.ankles[other]=plant(land,anklePair(to,other),land.pitches).ankles[other];
  const velocity=flightVelocity(take,land,.48);
  const arriving=v(-velocity.x,velocity.y-9.81*.48,0),still=v(0,0,0);
  const time=q*.82;let f:JumpFrame;
  if(time<.16){f=between(start,low,time/.16);f.hip=hermitePoint(start.hip,low.hip,arriving,still,time/.16,.16);f.ankles[support]=plant(f,anklePair(from,support),f.pitches).ankles[support];}
  else if(time<.34){f=between(low,take,frac(time,.16,.34));f.hip=hermitePoint(low.hip,take.hip,still,velocity,frac(time,.16,.34),.18);f.ankles[support]=plant(f,anklePair(from,support),f.pitches).ankles[support];}
  else f=contactFlight(take,land,frac(time,.34,.82),.48,.03);
  const swing=Math.sin(Math.PI*q);f.arms=[.25-direction*.50*swing,.25+direction*.50*swing];
  return f;
}
export const lateralBoundStudy=study('lateral-bound','Lateral Bound','侧向跨跳','从一只脚侧向蹬出，以另一只脚落地，再向相反方向跨跳；摆臂与侧向转移配合。',p=>{const q=norm(p);return jumpPose(boundHalf(q<.5?q*2:(q-.5)*2,q<.5?1:-1),v(0,0,0),{yaw:18,pitch:9,viewBox:'-35 -15 430 380'});},keys([[0,'左脚承重'],[.20,'向右跨出'],[.42,'侧向腾空'],[.50,'右脚落地'],[.70,'反向跨出'],[.92,'左脚准备接地']]),1640);

export function splitFrame(phase:number,alternate=false):JumpFrame {
  const p=norm(phase), half=alternate?p<.5?0:1:0,q=alternate?(p*2)%1:p,t=q*1.48;
  const s=half===0?1:-1, endSign=alternate?-s:s;
  const feet=(sign:number):[Vec3,Vec3]=>[v(-.15,.07,.31*sign),v(.15,.07,-.31*sign)];
  const a=feet(s),b=feet(endSign);
  const start=frame(v(0,.72,0),a,.07,.35,.75),crouch=frame(v(0,.61,0),a,.12,-.3,.55);
  const take=plant(frame(v(0,.915,.015),a,.025,1.30,.5),a,[-.50,-.50]);
  const land=plant(frame(v(0,.79,0),b,.08,.35,.75),b,[-.15,-.15]);
  const bottom=frame(v(0,.61,0),b,.12,.05,.6),end=frame(v(0,.72,0),b,.07,.35,.75);
  const velocity=flightVelocity(take,land,.42);let f:JumpFrame;
  if(t<.25)f=between(start,crouch,t/.25);
  else if(t<.46)f=launch(crouch,take,frac(t,.25,.46),.21,velocity,a);
  else if(t<.88)f=ballistic(take,land,frac(t,.46,.88),.42,.12);
  else if(t<1.08)f=absorb(land,bottom,frac(t,.88,1.08),.20,add(velocity,v(0,-9.81*.42,0)),b);
  else f=between(bottom,end,frac(t,1.08,1.48));
  return f;
}
export const fixedSplitSquatJumpStudy=study('fixed-split-squat-jump','Split Squat Jump','固定站距分腿跳','保持同一只脚在前，双脚在分腿站位蹬离地面并回到原站位缓冲。',p=>jumpPose(splitFrame(p),v(0,0,0),{yaw:-60,pitch:9,viewBox:'-15 -20 400 385'}),keys([[0,'分腿准备'],[.17,'下沉'],[.31,'蹬地'],[.45,'腾空不换腿'],[.59,'原位落地'],[.73,'缓冲']]),1480);
export const alternatingJumpLungeStudy=study('alternating-jump-lunge','Alternating Jump Lunge','交替弓步跳','分腿蹬离地面后在空中交换前后脚，落地吸收，再由另一侧发起。',p=>jumpPose(splitFrame(p,true),v(0,0,0),{yaw:-60,pitch:9,viewBox:'-15 -20 400 385'}),keys([[0,'左脚在前'],[.16,'蹬地'],[.23,'腾空换腿'],[.30,'右脚在前落地'],[.66,'再次蹬地'],[.80,'左脚在前落地']]),2960);

export function lineFrame(phase:number,lateral:boolean):JumpFrame {
  const p=norm(phase), first=p<.5, q=(p*2)%1, t=q*.48;
  const vector=lateral?v(.21,0,0):v(0,0,.24),sign=first?-1:1;
  const a=flatFeet(mul(vector,sign),.10),b=flatFeet(mul(vector,-sign),.10);
  const low=frame(add(mul(vector,sign),v(0,.895,0)),a,.045,.15,.75);
  const take=plant(frame(add(mul(vector,sign),v(0,.985,0)),a,.025,.25,.7),a,[-.48,-.48]);
  const land=plant(frame(add(mul(vector,-sign),v(0,.985,0)),b,.025,.25,.7),b,[-.48,-.48]);
  let f:JumpFrame;
  if(t<.16){
    const compression=Math.min(t,.16-t)/.08;
    const velocity=flightVelocity(take,land,.32);
    f=between(take,low,compression);
    f.hip=hermitePoint(take.hip,low.hip,mul(velocity,-1),v(0,0,0),compression,.08);
    f=plant(f,a,f.pitches);
  }
  else f=contactFlight(take,land,frac(t,.16,.48),.32,.018);
  return f;
}
function linePose(p:number,lateral:boolean){const pose=jumpPose(lineFrame(p,lateral),v(0,0,0),{yaw:lateral?10:-60,pitch:11,viewBox:'-20 -20 400 385'});pose.apparatus={rods:[{id:'floor-line',a:lateral?v(0,.005,-.35):v(-.42,.005,0),b:lateral?v(0,.005,.35):v(.42,.005,0),radius:.003}]};return pose;}
export const lateralLineHopStudy=study('lateral-line-hop','Lateral Line Hop','双脚侧向跳线','双脚并拢小幅侧向越过地面线条，快速接地后反向弹回，保持低幅节奏。',p=>linePose(p,true),keys([[0,'左侧接地'],[.17,'蹬伸'],[.33,'越线'],[.50,'右侧接地'],[.83,'反向越线']]),960);
export const forwardBackLineHopStudy=study('forward-back-line-hop','Forward-back Line Hop','双脚前后跳线','双脚低幅向前和向后越线，前掌接地、轻缓冲后连续换向。',p=>linePose(p,false),keys([[0,'线后接地'],[.17,'向前蹬伸'],[.33,'向前越线'],[.50,'线前接地'],[.83,'向后越线']]),960);
export const singleLegPogoStudy=study('single-leg-pogo','Single-leg Pogo','单脚踝跳','固定同一只脚连续小幅弹跳，另一条腿保持悬空，支撑踝连续蹬伸和缓冲。',p=>jumpPose(pogoFrame(p,true),v(0,0,0),{yaw:-42,pitch:9,viewBox:'-20 -20 400 380'}),keys([[0,'单脚前掌接地'],[.18,'小幅缓冲'],[.36,'单脚蹬伸'],[.68,'腾空']]),440);
export const travelPlyometricStudies=[standingBroadJumpStudy,lateralBoundStudy,fixedSplitSquatJumpStudy,alternatingJumpLungeStudy,lateralLineHopStudy,forwardBackLineHopStudy,singleLegPogoStudy] as const;
