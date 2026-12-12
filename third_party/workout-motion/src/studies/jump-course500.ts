import { add, blend, sub, v } from './rig.js';
import type { Vec3, StudyPose } from './rig.js';
import { hermite, frame, flatFeet, norm, turn, between, plant, launch, absorb, flightVelocity, jumpPose } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
import { contactFlight, openJumpArms } from './plyometric320-common.js';
import { grip,rod } from './machine-common.js';
import { SIDES, X, Z } from './expansion-common.js';
import type { Mark } from './catalog500-entry.js';
export type Support='both'|'left'|'right'|'split';
export interface Station {x:number;z:number; support:Support; angle:number}
export function at(x=0,z=0,support:Support='both',angle=0):Station{return{x,z,support,angle};}
type Form='normal'|'ankle'|'tuck'|'loaded';
export interface Hop {to:Station; form:Form; air:number; pause:number}
export function hop(to:Station,form:Form='normal',air=.43,pause=.20):Hop{return {to,form,air,pause};}
function feet(st:Station):[Vec3,Vec3]{
 return flatFeet().map((f,i)=>add(v(st.x,0,st.z),turn(v(f.x,f.y,st.support==='split'?(i===0?.20:-.20):0),st.angle))) as [Vec3,Vec3];
}
function freeIndex(st:Station){return st.support==='left'?1:st.support==='right'?0:-1;}
function liftFree(f:JumpFrame,st:Station){
 const i=freeIndex(st);
 if(i===0||i===1){f.ankles[i]=add(f.hip,turn(v(i===1?.18:-.18,-.49,-.15),st.angle));f.pitches[i]=.10;}
 return f;
}
function posture(st:Station,y:number,lean:number,arm:number,pitch=0,back=0):JumpFrame{
 const base=v(st.x,y,st.z), hip=add(base,turn(v(st.support==='left'?-.105:st.support==='right'?.105:0,0,back),st.angle));
 const f=frame(hip,feet(st),lean,arm,.55);f.heading=st.angle;
 return liftFree(plant(f,feet(st),[pitch,pitch]),st);
}
interface Segment {seconds:number;get:(q:number)=>JumpFrame}
const mix=(a:JumpFrame,b:JumpFrame)=>(q:number)=>between(a,b,q);
function walkBack(from:Station,to:Station):Segment[]{
 // Establish two-foot support, then return one planted step at a time.
 const end=posture(to,.89,.04,.12),start=posture(from,.89,.04,.12);
 const pair=feet(from),target=feet(to),steps:Segment[]=[];let prev=start;
 const settle={...start,ankles:pair,pitches:[0,0] as [number,number]};
 steps.push({seconds:.38,get:mix(start,settle)});prev=settle;
 const count=Math.max(1,Math.ceil((Math.hypot(from.x-to.x,from.z-to.z)+Math.abs(from.angle-to.angle)*.25)/.40));
 for(let n=1;n<=count;n++)for(const side of [0,1] as const){
  const a=prev,bFeet=[...a.ankles] as [Vec3,Vec3];const turning=from.angle!==to.angle;
  bFeet[side]=turning?feet(at(from.x,from.z,'both',from.angle+(to.angle-from.angle)*n/count))[side]:blend(pair[side],target[side],n/count);
  const mid=blend(bFeet[0],bFeet[1],.5),b=frame(v(mid.x,.84,mid.z),bFeet,.06,.18,.5);
  b.heading=from.angle+(to.angle-from.angle)*(2*(n-1)+side+1)/(2*count);
  b.footHeadings=[...(a.footHeadings??[a.heading??0,a.heading??0])] as [number,number];b.footHeadings[side]=from.angle+(to.angle-from.angle)*n/count;
  steps.push({seconds:.36,get:q=>{const f=between(a,b,q);f.ankles[side].y+=.105*Math.sin(Math.PI*q)**2;return f;}});prev=b;
 }
 steps.push({seconds:.42,get:mix(prev,end)});return steps;
}
export function course(start:Station,hops:Hop[],yaw:number,loaded=false,anklePrimer=false){
 const segments:Segment[]=[],marks:Mark[]=[];let time=0,current=start,ready=posture(start,anklePrimer?.925:.89,.04,.12);
 const segment=(seconds:number,get:Segment['get'])=>{segments.push({seconds,get});time+=seconds;};
 const mark=(zh:string,en:string)=>marks.push([time,zh,en]);
 mark('准备站位','Set the starting stance');
 for(let i=0;i<hops.length;i++){
  const h=hops[i],to=h.to,fast=h.form==='ankle',short=anklePrimer&&fast,depth=short?.923:fast?.845:.70,down=posture(current,depth,fast?.05:.28,fast?.15:-.52,0,fast?0:-.075);
  const take=short?posture(current,1.003,.025,.24,-.43):posture(current,.955,fast?.025:.065,loaded?.1:1.45,-.47,.012);
  const contact=short?posture(to,1.003,.025,.24,-.43):posture(to,.86,.13,.45,-.12);
  const low=short?posture(to,.923,.04,.18):posture(to,fast?.82:.705,fast?.12:.27,.18,0,-.045);
  const vel=flightVelocity(take,contact,h.air),load=short?(i===0?.135:.015):anklePrimer?.18:i===0?.34:.10;
  segment(load,mix(ready,down));if(i===0)mark('压地蓄力','Load the support foot or feet');
  const drive=short?.085:fast?.155:.23;
  const from=current;
  // Capture the support station for this segment before starting the next hop.
  const supported=(start:JumpFrame,end:JumpFrame,q:number,dt:number,velocity:Vec3,station:Station,landing:boolean)=>{
   const f=(landing?absorb:launch)(start,end,q,dt,velocity,feet(station));
   if(short)f.hip.y=f.ankles[0].y+hermite(start.hip.y-start.ankles[0].y,end.hip.y-end.ankles[0].y,landing?velocity.y:0,landing?0:velocity.y,q,dt);
   return liftFree(f,station);
  };
  segment(drive,q=>supported(down,take,q,drive,vel,from,false));
  mark(i===0?'蹬离地面':'再次起跳',i===0?'Leave the floor':'Push off again');
  if(i===0)marks.push([time+h.air*.5,'腾空中段','Mid-flight']);
  segment(h.air,q=>{
   const f=contactFlight(take,contact,q,h.air,h.form==='tuck'?.28:short?.005:fast?.025:.095);
   if(from.angle!==to.angle)for(const side of [0,1] as const){
    const a=turn(sub(take.ankles[side],take.hip),-from.angle),b=turn(sub(contact.ankles[side],contact.hip),-to.angle);
    const point=add(f.hip,turn(blend(a,b,q*q*(3-2*q)),f.heading));
    f.ankles[side]=v(point.x,f.ankles[side].y,point.z);
   }
   return f;
  });
  mark('落地接力或缓冲','Touch down and accept the load');
  const impact=add(vel,v(0,-9.81*h.air,0)),brake=short?.088:.19;
  segment(brake,q=>supported(contact,low,q,brake,impact,to,true));
  if(h.pause>0)segment(h.pause,()=>low);
  ready=low;current=to;
 }
 const tall=posture(current,anklePrimer?.925:.89,.04,.12);
 segment(.36,mix(ready,tall));mark('稳住结束姿势','Stabilize the finish');segment(.24,()=>tall);
 if(current.x!==start.x||current.z!==start.z||current.support!==start.support||current.angle!==start.angle)
  for(const step of walkBack(current,start))segment(step.seconds,step.get);
 const seconds=time;
 return {seconds,marks:marks.map(([t,z,e])=>[t/seconds,z,e] as Mark),pose:(phase:number)=>{
  let t=norm(phase)*seconds;let f=segments[0].get(0);
  for(const part of segments){if(t<=part.seconds){f=part.get(t/part.seconds);break;}t-=part.seconds;}
  const p=openJumpArms(jumpPose(f,v(0,0,0),{yaw,pitch:11,viewBox:'-78 -64 560 433'}));
  if(loaded)loadTrap(p);return p;
 }};
}
function loadTrap(p:StudyPose){
 const sh=blend(p.joints.leftShoulder,p.joints.rightShoulder,.5),c=add(sh,v(0,-.595,-.015));
 const corners=[[-.52,0],[-.28,-.37],[.28,-.37],[.52,0],[.28,.37],[-.28,.37]].map(([x,z])=>add(c,v(x,0,z)));
 const rods=corners.map((q,i)=>rod('hex-frame-'+i,q,corners[(i+1)%6],.015));
 for(const[side,s]of SIDES){const h=add(c,v(s*.37,0,0));grip(p,side,h,Z,v(s*.6,0,-.3));
  Object.assign(p.handholds![side]!,{palmNormal:v(-s,0,0),thumb:Z});
  rods.push(rod(side+'-handle',add(h,v(0,0,-.14)),add(h,v(0,0,.14)),.013),rod(side+'-sleeve',add(c,v(s*.52,0,0)),add(c,v(s*.79,0,0)),.022));
  for(const z of [-.14,.14])rods.push(rod(side+'-brace-'+z,add(c,v(s*.37,0,z)),add(c,v(s*(.52-.24*.14/.37),0,z)),.013));
 }
 p.apparatus={rods};p.dumbbells=SIDES.map(([id,s])=>({id,center:add(c,v(s*.66,0,0)),axis:X,halfLength:.036,plateRadius:.16}));p.localOcclusion={...p.localOcclusion,handheld:true};
}
