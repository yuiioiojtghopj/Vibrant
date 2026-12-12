import {add,bendJoint,blend,BODY,mul,sub,unit,v} from './rig.js';
import type {StudyPose,Vec3} from './rig.js';
import {cycle,SIDES,X,Y,Z} from './expansion-common.js';
import {foot,forefootFrame,legTo,supportHand} from './bodyweight-common.js';
import {clothFloor,groundPose,openHand} from './mobility-common.js';
import {hollowBodyHold} from './core-stability.js';
import {superman} from './core-extension.js';
import {straightLeg} from './core-common.js';
import {TORSO_SECTIONS,rotateAbout,torsoFrameAt} from './torso-curve.js';
import {garmentGeometry} from './shorts.js';
import {floorBridge} from './ball-support500.js';
import {dipStudy} from './cable-dip.js';
import {raiseArm} from './accessory-upper.js';
import {entry} from './catalog500-entry.js';
import {grasp,mid,repetition} from './strength500-tools.js';

function rock(t:number,prone:boolean){
 const a=Math.sin(2*Math.PI*t)*(prone?.16:.21),p=prone?superman.pose(.44):hollowBodyHold.pose(0),rotate=(q:Vec3)=>rotateAbout(q,X,a);
 const j=p.joints;
 for(const k of Object.keys(j) as (keyof typeof j)[])j[k]=rotate(j[k]);
 if(p.torsoCurve)p.torsoCurve={...p.torsoCurve,pelvisUp:rotate(p.torsoCurve.pelvisUp)};
 const g=garmentGeometry(p),rings=[...g.pelvis,...g.legs.flatMap(l=>l.rings),...TORSO_SECTIONS.map(([t,rx,rz])=>({...torsoFrameAt(p,t),rx,rz}))];
 const low=Math.min(...rings.map(r=>r.center.y-Math.hypot(r.rx*r.side.y,r.rz*r.front.y)));
 for(const k of Object.keys(j) as (keyof typeof j)[])j[k]=add(j[k],v(0,-low,0));
 for(const[side]of SIDES){
  const h=p.handContacts?.[side],f=p.footFrames?.[side];
  if(h){h.center=add(rotate(h.center),v(0,-low,0));h.forward=rotate(h.forward);h.normal=rotate(h.normal);}
  if(f){f.forward=rotate(f.forward);f.normal=rotate(f.normal);}
 }
 delete p.groundContacts;return p;
}
function toesToBar(t:number){
 const a=cycle(t),shoulder=v(0,1.67,-.07),bar=v(0,2.245,.055);
 const start=add(shoulder,v(0,-1.347,.056)),end=add(bar,v(0,-.19,.01083-.041)),toeAngle=Math.PI*a;
 const footF=v(0,Math.sin(toeAngle/2),Math.cos(toeAngle/2)),footN=v(0,Math.cos(toeAngle/2),-Math.sin(toeAngle/2));
 const ankle=blend(start,end,a);ankle.z+=.86*Math.sin(Math.PI*a);
 const hip=bendJoint(shoulder,ankle,BODY.torso,.859-.060*a,v(0,shoulder.z-ankle.z,ankle.y-shoulder.y)),up=unit(sub(shoulder,hip)),p=groundPose(hip,up);
 for(const[side,s]of SIDES){
  legTo(p,side,add(ankle,v(s*(.115+.070*a),0,0)),v(s*.60*a,-.3,1),footF,footN);
  grasp(p,side,add(bar,v(s*.334,0,0)),X,v(s*.6,-.2,-.3));
 }
 p.bar={center:bar,halfLength:.63,plateRadius:0,support:'hands',kind:'pull-up-bar',depthPolicy:'physical'};
 p.camera={yaw:68,pitch:13,viewBox:'-54 -48 472 430'};return p;
}
function pikeLift(t:number){
 const a=cycle(t),p=groundPose(v(0,.13,0),unit(v(0,1,.09)));
 for(let i=0;i<3;i++){
  const hip=mid(p,'Hip'),down=(hip.y-.07)/.87-.33*a;
  for(const[side]of SIDES)straightLeg(p,side,v(0,-down,Math.sqrt(1-down*down)),Y);
  const dy=clothFloor(p);
  for(const k of Object.keys(p.joints) as (keyof typeof p.joints)[])p.joints[k]=add(p.joints[k],v(0,-dy,0));
 }
 for(const[side,s]of SIDES){
  supportHand(p,side,v(s*.235,0,.15),v(s*.65,-.8,-.40));
 }
 p.camera={yaw:67,pitch:15,viewBox:'-30 110 410 255'};return p;
}
function frog(){
 const p=groundPose(v(0,.66,-.095),unit(v(0,-.32,.95)));
 for(const[side,s]of SIDES){
  supportHand(p,side,v(s*.215,0,.15),v(s*.8,0,-.58));
  const j=p.joints,sh=j[`${side}Shoulder`],elbow=j[`${side}Elbow`],hip=j[`${side}Hip`];
  const seat=add(blend(sh,elbow,.85),v(s*.07,.042,-.04));
  const knee=add(hip,mul(unit(sub(seat,hip)),BODY.thigh));
  j[`${side}Knee`]=knee;foot(p,side,add(knee,mul(unit(v(-s*.20,.24,-1)),BODY.shin)),v(0,-.45,-.893),v(0,-.893,.45));
 }
 p.camera={yaw:48,pitch:14,viewBox:'-32 110 415 250'};return p;
}
function shrimp(t:number){
 const a=cycle(t),up=unit(v(-.10,1,-.12)),hip=v(-.135,.90-.40*a,-.015*a),p=groundPose(hip,up);
 const sh=add(hip,mul(up,BODY.torso)),sideAxis=unit(v(1,.10,0));
 for(const[side,sign]of SIDES)p.joints[`${side}Shoulder`]=add(sh,mul(sideAxis,sign*BODY.shoulderHalf));
 p.camera={yaw:55,pitch:14,viewBox:'-40 40 454 335'};
 legTo(p,'left',v(-.14,.07,0),Z);
 const thigh=unit(v(.10,-1,-.40-.15*a)),knee=add(p.joints.rightHip,mul(thigh,BODY.thigh));
 const folded=unit(v(.10,1,-.60-.05*a)),ankle=add(knee,mul(folded,BODY.shin));
 p.joints.rightKnee=knee;foot(p,'right',ankle,v(0,-.80,-.60),v(0,-.60,.80));
 const contact=add(ankle,v(.05243,.025,.032));supportHand(p,'right',contact,v(.8,-.4,-.75),v(0,-.80,-.60),X);
 raiseArm(p,'left',unit(v(-.23,-.12,.95)),v(-.18,.08,1));
 openHand(p,'left',Z,unit(v(-1,.1,0)));return p;
}
function bridgeMarch(t:number){
 const p=floorBridge(.54),q=Math.sin(2*Math.PI*t);
 for(const[side,s]of SIDES){
  const step=Math.max(0,q*s)**2,ankle=v(s*.17,.07,.56);
  legTo(p,side,add(ankle,v(0,step*.285,-step*.19)),Y);
 }return p;
}
function snowAngel(t:number){
 const p=superman.pose(0),a=cycle(t),angle=-1.25+2.58*a;
 for(const[side,s]of SIDES){
  const dir=unit(v(s*Math.cos(angle),-.137,Math.sin(angle)));raiseArm(p,side,dir,unit(add(dir,v(0,.015,.02))));
  openHand(p,side,dir,Y);
  const sole=v(0,-Math.sqrt(1-.65**2),.65),ankleY=.19*.65+.041*sole.y;
  const dy=(ankleY-p.joints[`${side}Hip`].y)/(BODY.thigh+BODY.shin);
  straightLeg(p,side,v(s*.045,dy,-Math.sqrt(1-.045**2-dy**2)),sole);
 }return p;
}
function sitThrough(t:number){
 const a=cycle(t),sh=v(0,.55,.35),hip=v(.02+.16*a,.44-.16*a,-.10+.13*a),up=unit(sub(sh,hip)),p=groundPose(hip,up);
 const across=rotateAbout(X,up,1.05*a),center=mid(p,'Shoulder');
 for(const[side,s]of SIDES){p.joints[`${side}Shoulder`]=add(center,mul(across,s*.20));p.joints[`${side}Hip`]=add(hip,mul(across,s*.10));}
 p.torsoCurve={pelvisUp:up,flexion:0};const f=forefootFrame(-.88);
 legTo(p,'right',v(.32,.07,-.10),v(1,1.2,.3));
 const swing=forefootFrame(-.88*(1-a));
 const passing=blend(v(-.15,f.height,-.34),v(.964,.155,.23),a);
 passing.z+=4*.27*a*(1-a);
 legTo(p,'left',passing,v(-.2,.85,1.2),swing.forward,swing.normal);
 supportHand(p,'left',v(-.20,0,.40),v(-.80,.16,-.48));
 const hand=blend(v(.27,0,.40),add(p.joints.rightShoulder,v(.22,.08,-.11)),a);
 supportHand(p,'right',hand,v(.9,.08,-.4));p.camera={yaw:31,pitch:17,viewBox:'-60 68 475 307'};return p;
}
function support(){
 const p=dipStudy.pose(0);
 for(const[side,s]of SIDES){
  const j=p.joints,sh=j[`${side}Shoulder`],c=v(s*.28,1.10,0);
  const rise=Math.sqrt(.638**2-(sh.x-c.x)**2-(sh.z-c.z)**2)+1.1-sh.y;
  j[`${side}Shoulder`]=add(sh,v(0,rise,0));j[`${side}Hip`]=add(j[`${side}Hip`],v(0,rise,0));
  for(const part of ['Knee','Ankle','Toe'] as const)j[`${side}${part}`]=add(j[`${side}${part}`],v(0,rise,0));
  if(side==='right'){j.head=add(j.head,v(0,rise,0));j.neck=add(j.neck,v(0,rise,0));}
  const hand=grasp(p,side,c,Z,v(s*.42,-.32,-1));hand.grip='neutral';hand.palmNormal=v(-s,0,0);hand.thumb=Z;
 }return p;
}
const hold=(id:string,en:string,zh:string,guide:string,english:string,pose:()=>StudyPose)=>{
 const item=entry('bodyweight',id,en,zh,guide,english,4.6,pose,[[0,'保持支撑','Hold the support']]);
 item.study.isometric=true;return item;
};
export const floorStrength500=[
 repetition('core','hollow-rock','Hollow Rock','空心体前后摇','保持肩腿离地与固定的空心体弧度，以背部承重前后摇动。','Keep the hollow shape as the contact region rolls along the back.',3.8,t=>rock(t,false),['保持空心体','Hold hollow'],['向髋侧滚动','Rock toward the hips'],[[0,'中央','Center'],[.25,'一端抬高','Rock forward'],[.75,'另一端抬高','Rock back']]),
 repetition('core','arch-rock','Arch Rock','俯卧弓形摇摆','维持俯卧弓形，胸腿同时伸展，身体沿腹侧前后摇动。','Hold the extended arch and rock on the front of the trunk.',3.8,t=>rock(t,true),['弓形准备','Set the arch'],['沿腹部滚动','Rock on the abdomen'],[[0,'中央','Center'],[.25,'向腿侧摇','Rock toward the legs'],[.75,'向胸侧摇','Rock toward the chest']]),
 repetition('core','hanging-toes-to-bar','Hanging Toes-to-bar','悬垂脚尖触杠','双手握定横杆，抬腿并卷起骨盆，双鞋尖接触杠后缓慢下放。','From a fixed hang raise the legs, curl the pelvis and bring the toes to the bar.',4.6,toesToBar,['悬垂','Hang'],['双脚触杠','Touch the bar']),
 repetition('core','seated-pike-leg-lift','Seated Pike Leg Lift','直角坐双腿抬起','坐姿伸直双腿，两掌撑地，在臀部留在地面的情况下将脚跟抬起。','Sit tall with both palms down. Keep the seat grounded and lift the straight legs.',3.6,pikeLift,['双腿伸直','Extend the legs'],['抬起脚跟','Lift the heels']),
 hold('frog-stand','Frog Stand','屈膝蛙式手撑','双掌撑地、屈肘，将双膝置于同侧上臂并提起双脚，保持平衡。','Balance on the palms with the knees supported by the upper arms and both feet lifted.',frog),
 repetition('bodyweight','shrimp-squat','Shrimp Squat','虾式单腿蹲','右手扶住向后折起的右脚，左腿承重下蹲，再伸膝站起。','Hold the rear foot with the same-side hand and squat on the planted leg.',4.6,shrimp,['单脚站立','Stand on one leg'],['后膝下沉','Lower the rear knee']),
 repetition('bodyweight','glute-bridge-march','Glute Bridge March','臀桥交替抬膝','双脚起桥，在保持骨盆抬高时交替将一只脚抬离地面。','Lift into a bridge and alternately raise each foot without lowering the hips.',4.2,bridgeMarch,['桥式准备','Set the bridge'],['单侧提膝','Lift one knee'],[[0,'双脚承重','Both feet down'],[.25,'右脚离地','Lift right'],[.50,'双脚落地','Return to both feet'],[.75,'左脚离地','Lift left']]),
 repetition('bodyweight','prone-snow-angel','Prone Snow Angel','俯卧反向雪天使','俯卧时双臂由髋侧沿地面上方划弧，展向头顶再返回。','Sweep the long arms just off the floor from the hips toward overhead and return.',4.1,snowAngel,['双手在髋侧','Set at the hips'],['向头顶展开','Sweep overhead']),
 repetition('bodyweight','floor-sit-through','Floor Sit-through','四点支撑穿腿转髋','从四点支撑转动髋部，抬右手，将左腿穿过身下向右伸出，再返回。','From a quadruped hover lift the right hand, turn the hips and thread the left leg through to the right.',4.2,sitThrough,['四点支撑','Set the hover'],['异侧穿腿','Thread the leg through']),
 hold('parallel-bar-support-hold','Parallel Bar Support Hold','双杠直臂支撑','双掌握住平行横杆，伸肘下压肩部，双脚悬空保持。','Press down through both bars with long arms and hold the legs suspended.',support)
];
