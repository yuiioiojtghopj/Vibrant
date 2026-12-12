import {add,bendJoint,blend,BODY,cross,length,mul,sub,unit,v} from './rig.js';
import type {Vec3} from './rig.js';
import {SIDES} from './expansion-common.js';
import {legTo} from './bodyweight-common.js';
import {jumpRopeBasicStudy} from './conditioning-rhythm.js';
import {rod} from './machine-common.js';
import {grasp,repetition} from './strength500-tools.js';
import {norm,smooth,frac} from './plyometric-common.js';

type Skill='alternate'|'double'|'cross';
function orbitLength(ends:Vec3[],sideWidth:number,rotation:number,axes:Vec3[],crossed:number,total:number){
 const shape=(r:number)=>Array.from({length:49},(_,i)=>{
  const a=i*Math.PI/48,k=Math.sin(a),center=blend(ends[0],ends[1],(1-Math.cos(a))/2);
  const flare=crossed*k*(1-k)**3;
  const bow=v(-Math.cos(a)*sideWidth*k*k,-r*k*Math.cos(rotation),r*k*Math.sin(rotation)+.65*flare);
  return add(add(center,bow),mul(axes[i<24?0:1],.80*flare));
 });
 let lo=.55,hi=2.2;
 for(let i=0;i<20;i++){const r=(lo+hi)/2,points=shape(r);let dist=0;
  for(let j=1;j<points.length;j++)dist+=length(sub(points[j],points[j-1]));
  if(dist<total)lo=r;else hi=r;
 }return shape((lo+hi)/2);
}
function ropeSkill(t:number,kind:Skill){
 const half=norm(t)*(kind==='alternate'?2:1),q=half%1,p=jumpRopeBasicStudy.pose(q),air=frac(q,.36,1);
 if(kind==='alternate'){
  for(const[side,s]of SIDES){
   const carry=.5+.5*(Math.floor(half)===0?s:-s)*(1-2*smooth(frac(q,.49,.86)));
   const foot=p.joints[`${side}Ankle`],f=p.footFrames![side]!;
   legTo(p,side,add(foot,v(0,.127*carry,.074*carry)),v(s*.08,.02,1),f.forward,f.normal);
  }
 }
 const jump=kind==='double'?.20*Math.sin(Math.PI*air)**2:0;
 if(jump)for(const j of Object.values(p.joints))j.y+=jump;
 const doubleTurns=q<.56?(q-.56)/.72:q<.84?(q-.56)/.28:1+(q-.84)/.72;
 const angle=2*Math.PI*(kind==='double'?doubleTurns:q-(.16+.14)/.44);
 const crossed=kind==='cross'?smooth(frac(q,0,.21))*(1-smooth(frac(q,.78,.98))):0;
 const ends:Vec3[]=[],axes:Vec3[]=[],rods=[];
 for(const[side,s]of SIDES){
  const base=p.handholds![side]!,center=add(base.center,v(0,jump,0));
  const shaft=unit(v(s*(1-2*crossed),s*.85*Math.sin(Math.PI*crossed)+.10*Math.cos(angle),.10*Math.sin(angle)+.80*Math.sin(Math.PI*crossed)));
  if(crossed){
   center.x=s*(Math.abs(center.x)*(1-crossed)-.145*crossed);
   center.z+=(-.005+.055*s)*crossed;center.y+=(.14+.09*s)*crossed;
  }
  if(kind==='double')center.y-=.055;
  if(kind==='double')center.z+=.024*(Math.sin(angle)-Math.sin(2*Math.PI*(q-(.16+.14)/.44)));
  const elbow=sub(p.joints[`${side}Elbow`],p.joints[`${side}Shoulder`]);
  const pole=blend(elbow,v(s*1.1,-.70,-.35),crossed);
  // At the crossing the two forearms approach on different height planes.
  const gripAxis=kind==='alternate'?base.axis:shaft;
  grasp(p,side,center,gripAxis,pole);
  if(kind==='cross'){
   const sh=p.joints[`${side}Shoulder`],el= bendJoint(sh,center,BODY.upperArm,BODY.forearm+.061,pole);
   p.joints[`${side}Elbow`]=el;p.joints[`${side}Wrist`]=add(center,mul(unit(sub(el,center)),.061));
   const reach=unit(sub(center,el)),normal=unit(cross(gripAxis,reach));
   Object.assign(p.handholds![side]!,{center,palmNormal:normal,thumb:mul(unit(cross(normal,reach)),s)});
  }
  const end=add(center,mul(gripAxis,.16));ends.push(end);axes.push(gripAxis);rods.push(rod(side+'-rope-handle',sub(center,mul(gripAxis,kind==='cross'?.046:.07)),end,.014));
 }
 const spread=.70*(1-crossed)-.68*crossed,points=orbitLength(ends,spread,angle,axes,crossed,kind==='cross'?3.40:3.28);
 for(let i=0;i<48;i++)rods.push(rod('rope-segment-'+i,points[i],points[i+1],.005));
 p.apparatus={rods};return p;
}
export const skip500=[
 repetition('conditioning','alternating-foot-jump-rope','Alternating-foot Jump Rope','交替脚跳绳','两手各带动一圈绳，左右脚轮流承重，另一脚轻提。','Turn the rope once per hop and alternate the landing foot.',.88,t=>ropeSkill(t,'alternate'),['左脚承重','Land on the left'],['右脚承重','Land on the right'],[[0,'左脚承重','Land on the left'],[.316,'第一次过绳','First rope pass'],[.5,'右脚承重','Land on the right'],[.816,'第二次过绳','Second rope pass']]),
 repetition('conditioning','double-under-jump-rope','Double-under Jump Rope','双摇跳绳','双脚同时蹬地，在同一次腾空中以手腕连续转两圈绳，再前掌落地。','Jump once and turn the rope twice under both feet before the next landing.',.62,t=>ropeSkill(t,'double'),['蹬地起跳','Push off'],['连续转绳','Turn the rope twice'],[[0,'落地缓冲','Cushion the landing'],[.526,'第一圈过脚','First turn underfoot'],[.60,'空中加速转绳','Keep turning in the air'],[.827,'第二圈过脚','Second turn underfoot']])
];
export const crossRope500=repetition('conditioning','jump-rope-crossover','Jump Rope Crossover','交叉臂跳绳','两手在腹前交叉，手腕继续带绳转过双脚，再打开双臂。','Cross the hands in front, jump through the crossed loop and open the arms again.',.75,t=>ropeSkill(t,'cross'),['打开绳柄','Open the handles'],['交叉过绳','Jump the crossed loop'],[[0,'双臂打开','Arms open'],[.21,'腹前交叉','Cross the hands'],[.640,'从交叉绳环跳过','Jump the crossed loop'],[.91,'打开双臂','Uncross the arms']]);
