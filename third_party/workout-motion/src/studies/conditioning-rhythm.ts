import { add, BODY, cross, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { body, SIDES, study, Y } from './expansion-common.js';
import { foot } from './bodyweight-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { rod } from './machine-common.js';
import { hermite, norm, plantedAnkle } from './plyometric-common.js';

/** Ground acceleration connects the downward and upward flight velocities. */
function runnerHip(t:number){const half=(norm(t)*2)%1,contact=.16/.38,velocity=9.81*.22/2;if(half<contact)return hermite(.945,.945,-velocity,velocity,half/contact,.16);const seconds=(half-contact)*.38;return .945+velocity*seconds-9.81*seconds*seconds/2;}
function runningPose(p:number,kicks=false):StudyPose {
 const t=norm(p),hipY=runnerHip(t),hips=v(0,hipY,0),feet:Vec3[]=[],pitches:number[]=[];
 for(const[i,side]of ['left','right'].entries()){
  const q=norm(t+i*.5),contact=.16/.76;
  if(q<contact){const dip=Math.sin(Math.PI*q/contact)**2,pitch=-.65*(1-dip);feet.push(plantedAnkle(v(i?.13:-.13,.07,0),pitch));pitches.push(pitch);}
  else {const u=(q-contact)/(1-contact),wave=Math.sin(Math.PI*u)**2,base=plantedAnkle(v(i?.13:-.13,.07,0),-.65);
   if(kicks){const thigh=.08+.10*wave,shin=2.52*wave,knee=add(add(hips,v(side==='left'?-.10:.10,0,0)),mul(v(0,-Math.cos(thigh),Math.sin(thigh)),BODY.thigh)),target=add(knee,mul(v(0,-Math.cos(shin),-Math.sin(shin)),BODY.shin));feet.push(add(add(mul(base,1-wave),mul(target,wave)),v(0,.18*wave*(1-wave)+.01*wave,0)));pitches.push(-.65-1.87*wave*wave);}
   else {feet.push(add(base,v(0,.50*wave,.22*wave)));pitches.push(-.65+.55*wave);}
  }
 }
 const pose=accessoryPose(body(hips,unit(v(0,1,.04)),feet as [Vec3,Vec3],kicks?v(0,.05,1):Y));
 for(const[i,[side,s]]of SIDES.entries()){const pitch=pitches[i];foot(pose,side,feet[i],v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));const a=.65*Math.sin(2*Math.PI*t+(kicks?s:-s)*Math.PI/2);raiseArm(pose,side,v(s*.16,-Math.cos(a),Math.sin(a)),v(s*.12,Math.sin(a),Math.cos(a)));}
 pose.camera={yaw:62,pitch:10,viewBox:'-35 -15 435 385'};return pose;
}
export const highKneesRunStudy=study('high-knees-run','High-Knees Run','高抬腿跑','左右快速交替抬膝并摆动对侧手臂，支撑脚短暂蹬地，换步之间有腾空。',p=>runningPose(p),[{phase:0,label:'左脚接地、右膝抬起'},{phase:.25,label:'换步腾空'},{phase:.5,label:'右脚接地、左膝抬起'},{phase:.75,label:'再次换步'}],760);
export const buttKicksStudy=study('butt-kicks','Butt Kicks','后踢腿跑','保持大腿朝下，左右脚跟交替向臀部折回，手臂与小跑节奏配合。',p=>runningPose(p,true),[{phase:0,label:'左脚接地、右脚跟折回'},{phase:.25,label:'轻跳换步'},{phase:.5,label:'右脚接地、左脚跟折回'},{phase:.75,label:'连续换步'}],760);

export const jumpRopeBasicStudy=study('jump-rope-basic','Basic Jump Rope','基础跳绳','双手转动一根跳绳，每次小跳让绳从双脚下穿过，前掌落地缓冲后连续下一跳。',p=>{
 const t=norm(p),seconds=t*.44,air=seconds>=.16,q=air?(seconds-.16)/.28:seconds/.16,velocity=9.81*.28/2,hipY=air?.98+velocity*(seconds-.16)-9.81*(seconds-.16)**2/2:hermite(.98,.98,-velocity,velocity,q,.16),pitch=air?-.65:-.65*(1-Math.sin(Math.PI*q)**2),feet:[Vec3,Vec3]=[plantedAnkle(v(-.11,.07,0),pitch),plantedAnkle(v(.11,.07,0),pitch)];
 if(air)for(const a of feet)a.y+=.16*Math.sin(Math.PI*q)**2;
 const pose=accessoryPose(body(v(0,hipY,0),Y,feet)),rods=[],rotation=2*Math.PI*(t-(.16+.14)/.44),ends:Vec3[]=[];
 for(const[i,[side,s]]of SIDES.entries()){
  foot(pose,side,feet[i],v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));
  const upper=unit(v(s*.35,-1,.55)),lower=unit(v(s*.30,-.22+.055*Math.cos(rotation),1+.055*Math.sin(rotation)));
  raiseArm(pose,side,upper,lower);const center=add(pose.joints[`${side}Wrist`],mul(lower,.05)),axis=unit(v(s,.10*Math.cos(rotation),.10*Math.sin(rotation))),normal=unit(cross(axis,lower));
  (pose.handholds??={})[side]={center,axis,grip:'pronated',palmNormal:normal,thumb:mul(unit(cross(normal,lower)),s)};
  const end=add(center,mul(axis,.16));ends.push(end);rods.push(rod(side+'-rope-handle',sub(center,mul(axis,.07)),end,.014));
 }
 const ropeNodes=(radius:number)=>Array.from({length:49},(_,i)=>{const a=Math.PI*i/48,u=(1-Math.cos(a))/2,center=add(mul(ends[0],1-u),mul(ends[1],u));return add(center,v(-Math.cos(a)*.70*Math.sin(a)**2,-radius*Math.sin(a)*Math.cos(rotation),radius*Math.sin(a)*Math.sin(rotation)));});
 // Wrist-driven endpoints move together. Preserve the complete rope length
 // by adjusting its bow, rather than stretching each segment between frames.
 let low=1,high=1.3;for(let k=0;k<38;k++){const mid=(low+high)/2,points=ropeNodes(mid),length=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.y-points[i].y,p.z-points[i].z),0);if(length<3.28)low=mid;else high=mid;}
 const nodes=ropeNodes((low+high)/2);
 for(let i=0;i<48;i++)rods.push(rod('rope-segment-'+i,nodes[i],nodes[i+1],.005));pose.apparatus={rods};pose.camera={yaw:25,pitch:10,viewBox:'-65 -40 490 420'};return pose;
},[{phase:0,label:'前掌落地缓冲'},{phase:.36,label:'前掌蹬地'},{phase:.632,label:'绳从脚下通过'},{phase:.88,label:'绳向前上方转动'}],440);
export const rhythmConditioningStudies=[highKneesRunStudy,buttKicksStudy,jumpRopeBasicStudy] as const;
