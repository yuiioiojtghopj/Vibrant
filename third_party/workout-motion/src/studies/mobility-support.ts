import { add, BODY, mul, unit, v } from './rig.js';
import { arm, cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { foot, legTo, quadrupedPose, supportHand } from './bodyweight-common.js';
import { raiseArm } from './accessory-upper.js';
import { groundPose, halfKneel, openHand } from './mobility-common.js';
import { applyTorsoCurve, torsoFrameAt } from './torso-curve.js';
import { pad } from './machine-common.js';

export const halfKneelingAdductorShiftStudy=study('half-kneeling-adductor-shift','Half-kneeling Adductor Shift','半跪姿内收肌侧移','左膝跪地、右脚向侧方踩稳，躯干保持直立；骨盆缓慢向跪侧移动，使右侧大腿内侧延长，再回到中间。',p=>{
 const a=cycle(p),x=.02-.14*a,knee=v(-.10,.0430,-.15),hips=v(x,knee.y+Math.sqrt(BODY.thigh**2-x*x),-.15),pose=groundPose(hips),j=pose.joints;j.leftKnee=knee;foot(pose,'left',add(knee,v(0,.10,-Math.sqrt(BODY.shin**2-.10**2))),v(0,-.3,-Math.sqrt(.91)),v(0,Math.sqrt(.91),-.3));legTo(pose,'right',v(.72,.07,-.15),unit(v(1,.3,.1)));
 for(const[side,s]of SIDES){const d=unit(v(s*.65,-.8,.25));raiseArm(pose,side,d,d);openHand(pose,side,d,X);}pose.camera={yaw:20,pitch:19,viewBox:'-20 70 405 290'};return pose;
},stages('一膝跪地、另一脚侧向踩稳','骨盆移向跪侧','侧方腿延长、上身直立'),5000);

export const wallThoracicExtensionStudy=study('wall-thoracic-extension','Wall Thoracic Extension','扶墙胸椎伸展','双掌固定扶墙，双脚踩稳；髋向后移、胸廓逐渐下沉，让上背在双臂之间延长，再平稳还原。',p=>{
 const a=cycle(p),angle=.80+.35*a,up=v(0,Math.cos(angle),Math.sin(angle)),pose=groundPose(v(0,.80-.08*a,-.25-.15*a),up);applyTorsoCurve(pose,{pelvisUp:up,flexion:-.16*a});for(const[side,s]of SIDES){legTo(pose,side,v(s*.20,.07,0),Z);supportHand(pose,side,v(s*.24,1.20,.50),v(s*.6,.5,-.4),Y,mul(Z,-1));}
 pose.apparatus={pads:[{...pad('wall',v(0,1.0,.50),Y,2.0,1.2,mul(Z,-1),X,.035),handSupport:true,armSupport:true}]};pose.camera={yaw:113,pitch:15,viewBox:'-15 -20 410 380'};return pose;
},stages('双手扶墙、髋略后移','胸廓下沉、髋后移','上背在双臂之间延长'),5400);

export const seatedHamstringReachStudy=study('seated-hamstring-reach','Seated Hamstring Reach','坐姿腘绳肌前伸','双腿延长、脚跟落地坐稳；从髋部向前折叠，保持背部延长，双手向脚两侧伸出，再回坐。',p=>{
 const a=cycle(p),lean=.15+.70*a,up=v(0,Math.cos(lean),Math.sin(lean)),pose=groundPose(v(0,.0954,0),up);applyTorsoCurve(pose,{pelvisUp:up,flexion:0});for(const[side,s]of SIDES){legTo(pose,side,v(s*.16,.065,.86),Y,Y,mul(Z,-1));const d=unit(v(s*.17,-.50*a,1));raiseArm(pose,side,d,d);openHand(pose,side,d,Y);}pose.camera={yaw:58,pitch:24,viewBox:'-15 110 390 260'};return pose;
},stages('长坐、双脚跟支撑','从髋向前折叠','双手沿腿外侧前伸'),5200);

export const halfKneelingSideBendStudy=study('half-kneeling-side-bend','Half-kneeling Side Bend','半跪姿侧屈伸展','左膝跪地、右脚踩稳，左臂举过头顶；胸廓向右侧弯，左侧身体延长，再回到直立半跪。',p=>{
 const a=cycle(p),pose=halfKneel(.10,.18);applyTorsoCurve(pose,{pelvisUp:Y,flexion:0,lateral:.46*a});const frame=torsoFrameAt(pose,1),left=unit(add(mul(frame.up,1),mul(frame.side,-.25)));raiseArm(pose,'left',left,left);openHand(pose,'left',left,frame.front);
 const right=unit(add(mul(frame.up,-.85),mul(frame.side,.65)));raiseArm(pose,'right',right,right);openHand(pose,'right',right,frame.front);pose.camera={yaw:24,pitch:13,viewBox:'-15 -15 405 375'};return pose;
},stages('半跪、左手过顶','胸廓向右侧弯','左侧身体延长'),5200);

export const kneelingWristExtensorRockStudy=study('kneeling-wrist-extensor-rock','Kneeling Wrist Extensor Rock','跪姿手背支撑后移','双膝与手背撑地、手指朝向膝盖；保持手背接触，小幅把髋向后移，再返回，表现手腕屈曲方向的伸展。',p=>{
 const a=cycle(p),pose=quadrupedPose(),j=pose.joints,kneeY=j.leftKnee.y,dz=-.08*a,hips=v(0,kneeY+Math.sqrt(BODY.thigh**2-dz**2),-.30+dz);j.leftHip=add(hips,v(-.1,0,0));j.rightHip=add(hips,v(.1,0,0));applyTorsoCurve(pose,{pelvisUp:unit(v(0,.13,1)),flexion:0});
 Object.assign(pose,{exactSurfaceContours:true,surfaceFeet:true,shorts:{hipFlexion:true,anchoredWaist:true,continuousYoke:true},localOcclusion:{hips:true,elbows:true}});
 for(const[side,s]of SIDES){const center=v(s*.26,.014,.26),forward=mul(Z,-1);arm(j,side,add(center,v(0,.024,.05)),v(s*.6,.15,-.3));pose.handContacts![side]={center,forward,normal:mul(Y,-1)};}pose.camera={yaw:60,pitch:24,viewBox:'-10 115 395 250'};return pose;
},stages('双膝手背支撑、指向膝','髋小幅向后移','手背保持接地'),4800);
export const supportMobilityStudies=[halfKneelingAdductorShiftStudy,wallThoracicExtensionStudy,seatedHamstringReachStudy,halfKneelingSideBendStudy,kneelingWristExtensorRockStudy] as const;
