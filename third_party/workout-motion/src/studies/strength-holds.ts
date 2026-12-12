import { add, BODY, mul, sub, unit, v } from './rig.js';
import { SIDES, study, Y, Z } from './expansion-common.js';
import { legTo, supportHand } from './bodyweight-common.js';
import { groundPose } from './mobility-common.js';
import { grip, pad, rod } from './machine-common.js';
import { shoeGeometry } from './feet.js';

export const reversePlankStudy=study('reverse-plank','Reverse Plank','反向平板支撑','胸口朝上，双掌与脚跟承重，髋部抬起并保持肩、髋、腿的长线。',()=>{
 const pitch=.25,forward=v(0,Math.sin(pitch),Math.cos(pitch)),normal=v(0,Math.cos(pitch),-Math.sin(pitch)),ankle=add(v(0,0,.85),add(mul(forward,.065),mul(normal,.07))),legProjection=Math.sqrt(.868**2-.05**2),upY=(.604-ankle.y)/(legProjection+BODY.torso),up=v(0,upY,-Math.sqrt(1-upY*upY)),pose=groundPose(add(ankle,mul(up,legProjection)),up);
 for(const[side,s]of SIDES){legTo(pose,side,add(ankle,v(s*.15,0,0)),Y,forward,normal);supportHand(pose,side,v(s*.27,0,-.45),v(s,-.15,.3));}pose.camera={yaw:67,pitch:18,viewBox:'-55 120 480 250'};return pose;
},[{phase:0,label:'胸朝上、掌和脚跟支撑保持'}],4200,true);

export const lSitStudy=study('l-sit','L-Sit','L字支撑','双手压住平行支撑杆，肩部下沉、双腿伸直向前悬空，保持身体呈L形。',()=>{
 const gripY=.25,hipY=gripY+Math.sqrt(.639**2-.08**2)-BODY.torso,pose=groundPose(v(0,hipY,-.02)),rods=[];
 for(const[side,s]of SIDES){const hip=pose.joints[`${side}Hip`],ankle=add(hip,mul(Z,.87));pose.joints[`${side}Knee`]=add(hip,mul(Z,BODY.thigh));legTo(pose,side,ankle,Y,Y,mul(Z,-1));const center=v(s*.28,gripY,-.02);grip(pose,side,center,Z,v(s,-1,-.1));rods.push(rod(side+'-bar',v(s*.28,gripY,-.30),v(s*.28,gripY,.30),.018),rod(side+'-front-post',v(s*.28,.025,.25),v(s*.28,gripY,.25),.018),rod(side+'-rear-post',v(s*.28,.025,-.25),v(s*.28,gripY,-.25),.018),rod(side+'-front-foot',v(s*.28-.13,.018,.25),v(s*.28+.13,.018,.25),.018),rod(side+'-rear-foot',v(s*.28-.13,.018,-.25),v(s*.28+.13,.018,-.25),.018));}
 pose.apparatus={rods};pose.camera={yaw:61,pitch:18,viewBox:'-50 105 465 260'};return pose;
},[{phase:0,label:'双臂撑杆、直腿前伸悬空保持'}],4200,true);

export const wallHandstandHoldStudy=study('wall-handstand-hold','Wall Handstand Hold','靠墙倒立','双掌压地、双臂近伸直，身体倒置，双脚轻靠固定墙面并保持。',()=>{
 const shoulder=v(0,.624,.25),up=unit(v(0,-.938,-.347)),hips=sub(shoulder,mul(up,BODY.torso)),pose=groundPose(hips,up),legDirection=unit(v(0,1,.09)),forward=v(0,Math.sqrt(.75),.5),normal=v(0,-.5,Math.sqrt(.75));
 for(const[side,s]of SIDES){const hip=pose.joints[`${side}Hip`],ankle=add(hip,mul(legDirection,.87));legTo(pose,side,ankle,mul(Z,-1),forward,normal);supportHand(pose,side,v(s*.25,0,.30),v(s*.4,.2,-.3));}
 const wallZ=Math.max(...shoeGeometry(pose,'left').points.map(p=>p.z));pose.apparatus={pads:[{...pad('wall',v(0,1.18,wallZ),Y,2.36,1.15,mul(Z,-1),v(1,0,0),.035),backdrop:true}]};pose.camera={yaw:56,pitch:9,viewBox:'-55 -35 470 415'};return pose;
},[{phase:0,label:'双掌承重、双脚靠墙保持'}],4200,true);
export const holdStrengthStudies=[reversePlankStudy,lSitStudy,wallHandstandHoldStudy] as const;
