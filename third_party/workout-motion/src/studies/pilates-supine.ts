import { add, blend, BODY, mul, sub, unit, v } from './rig.js';
import { arm, cycle, SIDES, stages, study, Y } from './expansion-common.js';
import { foot, legTo, supportHand } from './bodyweight-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { supineCore } from './core-common.js';
import { openHand } from './mobility-common.js';
import { norm } from './plyometric-common.js';
import { torsoFrameAt } from './torso-curve.js';
import type { StudyPose } from './rig.js';
function base(flexion=.65){const pose=supineCore(flexion);Object.assign(pose,{...accessoryPose(pose.joints),torsoCurve:pose.torsoCurve});pose.camera={yaw:64,pitch:22,viewBox:'15 135 340 215'};pose.groundContacts=[];return pose;}
function legAngles(pose:StudyPose,side:'left'|'right',hipAngle:number,shinAngle:number){const j=pose.joints,thigh=v(0,Math.sin(hipAngle),Math.cos(hipAngle)),shin=v(0,Math.sin(shinAngle),Math.cos(shinAngle));j[`${side}Knee`]=add(j[`${side}Hip`],mul(thigh,BODY.thigh));foot(pose,side,add(j[`${side}Knee`],mul(shin,BODY.shin)),shin,v(0,Math.cos(shinAngle),-Math.sin(shinAngle)));}
function reachPalm(pose:StudyPose,side:'left'|'right',center:ReturnType<typeof v>,forward:ReturnType<typeof v>,normal:ReturnType<typeof v>){const s=side==='left'?-1:1;arm(pose.joints,side,add(sub(center,mul(forward,.05)),mul(normal,.024)),v(s,.25,-.3));(pose.handContacts??={})[side]={center,forward,normal};}
export const pilatesHundredStudy=study('pilates-hundred','Pilates Hundred','普拉提百次拍击','保持卷起的上背和桌面腿，双臂在身体两侧向前延长，轻快上下拍击；骨盆和双腿保持稳定。',p=>{
 const pose=base(.72),a=Math.sin(norm(p)*Math.PI*2);for(const[side,s]of SIDES){legAngles(pose,side,Math.PI/2,0);raiseArm(pose,side,v(s*.48,-.23+.06*a,1),v(s*.15,-.19+.06*a,1));openHand(pose,side,unit(sub(pose.joints[`${side}Wrist`],pose.joints[`${side}Elbow`])),Y);}return pose;
},[{phase:0,label:'卷起上背、桌面腿保持'},{phase:.25,label:'双臂轻快上拍'},{phase:.75,label:'双臂轻快下拍'}],900);
export const pilatesSingleLegStretchStudy=study('pilates-single-leg-stretch','Pilates Single Leg Stretch','普拉提单腿伸展','保持卷起，一腿屈膝收向胸前、另一腿向斜前方伸展；双手引导屈膝腿，交替换腿。',p=>{
 const t=norm(p),a=(1-Math.cos(t*2*Math.PI))/2,pose=base(.72);legAngles(pose,'left',.38+1.62*a,.38-.78*a);legAngles(pose,'right',2-1.62*a,-.40+.78*a);
 const shin=v(0,Math.sin(-.40),Math.cos(-.40)),fold=(side:'left'|'right')=>{const knee=add(pose.joints[`${side}Hip`],mul(v(0,Math.sin(2),Math.cos(2)),BODY.thigh));return {knee,ankle:add(knee,mul(shin,BODY.shin))};},left=fold('left'),right=fold('right');
 // Outside hand cradles the ankle, opposite hand guides the knee. Release
 // through the clear space above the abdomen while the legs exchange roles.
 for(const[side,s]of SIDES){const start=side==='left'?add(right.knee,v(-.0765,0,0)):add(sub(right.ankle,mul(shin,.10)),v(.064,0,0)),end=side==='left'?add(sub(left.ankle,mul(shin,.10)),v(-.064,0,0)):add(left.knee,v(.0765,0,0)),center=add(blend(start,end,a),v(s*.20*Math.sin(Math.PI*a),.10*Math.sin(Math.PI*a),-.08*Math.sin(Math.PI*a)));reachPalm(pose,side,center,shin,v(s,0,0));}return pose;
},[{phase:0,label:'右膝收回、左腿伸展'},{phase:.25,label:'双腿经过换侧'},{phase:.5,label:'左膝收回、右腿伸展'},{phase:.75,label:'再次换侧'}],3300);
export const pilatesDoubleLegStretchStudy=study('pilates-double-leg-stretch','Pilates Double Leg Stretch','普拉提双腿伸展','卷起上背，双腿从收屈向斜前方一起伸展，双臂向头侧延长；随后划弧收臂并屈膝还原。',p=>{
 const a=cycle(p),pose=base(.68),up=torsoFrameAt(pose,1).up;
 for(const[side,s]of SIDES){legAngles(pose,side,2-1.60*a,-.4+.80*a);const dir=unit(add(add(mul(v(0,.12,1),1-a),mul(up,a)),v(s*(.12+.90*Math.sin(Math.PI*a)),.20*Math.sin(Math.PI*a),0)));raiseArm(pose,side,dir,dir);openHand(pose,side,dir,Y);}pose.camera={yaw:65,pitch:20,viewBox:'-5 95 375 265'};return pose;
},stages('卷起、双腿收屈','手臂与双腿向远处延长','双臂向头侧、双腿伸展'),4200);
export const pilatesSingleStraightLegStretchStudy=study('pilates-single-straight-leg-stretch','Pilates Single Straight Leg Stretch','普拉提单直腿伸展','上背保持卷起，两条腿近伸直做剪刀交替；一腿抬高时双手靠近小腿，引导腿部向身体方向延长。',p=>{
 const a=(1-Math.cos(norm(p)*2*Math.PI))/2,pose=base(.72),left=.30+1.20*a,right=1.50-1.20*a;legAngles(pose,'left',left,left);legAngles(pose,'right',right,right);
 const target=v(.10*(1-2*a),.645,.187);for(const[side,s]of SIDES)reachPalm(pose,side,add(target,v(s*.10,0,-.02)),Y,v(s,0,0));pose.camera={yaw:66,pitch:20,viewBox:'0 75 375 285'};return pose;
},[{phase:0,label:'右腿抬高、左腿伸远'},{phase:.25,label:'直腿剪刀换侧'},{phase:.5,label:'左腿抬高、右腿伸远'},{phase:.75,label:'直腿交替还原'}],3400);
export const pilatesSingleLegCircleStudy=study('pilates-single-leg-circle','Pilates Single Leg Circle','普拉提仰卧单腿画圈','仰卧保持骨盆稳定，左腿延长贴近地面，右腿近伸直向上；从髋部带动右腿画小圆，双掌轻撑地面。',p=>{
 const pose=base(0),angle=norm(p)*2*Math.PI,dir=unit(v(.25*Math.sin(angle),.95,.20+.23*Math.cos(angle))),j=pose.joints;j.rightKnee=add(j.rightHip,mul(dir,BODY.thigh));foot(pose,'right',add(j.rightKnee,mul(dir,BODY.shin)),unit(v(0,dir.y,dir.z)),v(0,dir.z,-dir.y));legTo(pose,'left',v(-.10,.065,.15+Math.sqrt(.868**2-(.1161-.065)**2)),Y,Y,v(0,0,-1));for(const[side,s]of SIDES)supportHand(pose,side,v(s*.32,0,.08),v(s,.4,-.3));pose.camera={yaw:60,pitch:21,viewBox:'-5 60 380 305'};return pose;
},[{phase:0,label:'右腿在圆弧前侧'},{phase:.25,label:'右腿向外画圈'},{phase:.5,label:'右腿移向头侧'},{phase:.75,label:'右腿轻越中线回环'}],4000);
export const supinePilatesStudies=[pilatesHundredStudy,pilatesSingleLegStretchStudy,pilatesDoubleLegStretchStudy,pilatesSingleStraightLegStretchStudy,pilatesSingleLegCircleStudy] as const;
