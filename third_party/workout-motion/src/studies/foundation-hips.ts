import { add, BODY, mul, sub, unit, v } from './rig.js';
import { body, cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { foot, legTo, supportHand } from './bodyweight-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { openHand } from './mobility-common.js';
import { hipThrustStudy } from './lower-expansion.js';
import { singleLegGluteBridgeStudy } from './bodyweight-lower.js';
import { rotateAbout, torsoFrameAt, torsoSurfaceLocal } from './torso-curve.js';
import { rod } from './machine-common.js';
import { norm, smooth } from './plyometric-common.js';
function chestArms(pose:ReturnType<typeof accessoryPose>){const up=torsoFrameAt(pose,.5).up;for(const[side,s]of SIDES){const surface=torsoSurfaceLocal(pose,side==='left'?.78:.50,-s*.10),raw=mul(X,-s),n=surface.normal,dot=raw.x*n.x+raw.y*n.y+raw.z*n.z,forward=unit(sub(raw,mul(n,dot))),center=add(surface.point,mul(n,.016));const target=add(sub(center,mul(forward,.05)),mul(n,.024));importArm(pose.joints,side,target,add(add(v(s*.5,0,0),mul(up,-.4)),mul(torsoFrameAt(pose,.5).front,2)));(pose.handContacts??={})[side]={center,forward,normal:n};}}
import { arm as importArm } from './expansion-common.js';
export const singleLegHipThrustStudy=study('single-leg-hip-thrust','Single-leg Hip Thrust','单腿凳上臀推','上背靠凳沿，左脚踩地、右腿屈膝抬起；用左腿伸髋抬起骨盆，再控制下降。',p=>{
 const pose=hipThrustStudy.pose(p),up=torsoFrameAt(pose,0).up,dy=.0052+.016*(Math.asin(up.y)/.70);for(const q of Object.values(pose.joints))q.y+=dy;legTo(pose,'left',v(-.17,.07,.53),Y);pose.torsoCurve={pelvisUp:up,flexion:0};delete pose.bar;delete pose.apparatus;Object.assign(pose,{surfaceFeet:true,exactSurfaceContours:true,localOcclusion:{hips:true,elbows:true},shorts:{hipFlexion:true,anchoredWaist:true,continuousYoke:true}});foot(pose,'left',pose.joints.leftAnkle);pose.joints.rightKnee=add(pose.joints.rightHip,v(0,BODY.thigh,0));foot(pose,'right',add(pose.joints.rightKnee,v(0,0,BODY.shin)),Y,mul(Z,-1));chestArms(pose);pose.camera={yaw:67,pitch:20,viewBox:'-5 125 370 235'};return pose;
},[{phase:0,label:'上背靠凳、右腿抬起'},{phase:.19,label:'左腿蹬地伸髋'},{phase:.38,label:'骨盆抬高'},{phase:.73,label:'屈髋回落'}],4000);
export const hamstringWalkoutStudy=study('hamstring-walkout','Hamstring Walkout','臀桥脚跟走出','肩背与双掌固定撑地、骨盆抬起；两只脚跟交替小步向前走出，再逐步走回，保持髋部离地。',p=>{
 const t=norm(p)*4,index=Math.min(3,Math.floor(t)),q=smooth(t-index),pose=singleLegGluteBridgeStudy.pose(.44),feet=[v(-.16,.065,index<2?.49:.69),v(.16,.065,index<2?.49:.69)],moving=index%2===0?1:0;pose.surfaceFeet=true;pose.exactSurfaceContours=true;pose.torsoCurve={pelvisUp:torsoFrameAt(pose,0).up,flexion:0};if(index===1)feet[1].z=.69;if(index===3)feet[1].z=.49;feet[moving].z=index<2?.49+.20*q:.69-.20*q;feet[moving].y+=.055*Math.sin(Math.PI*q)**2;for(const[i,[side]]of SIDES.entries())legTo(pose,side,feet[i],Y,Y,mul(Z,-1));pose.camera={yaw:66,pitch:20,viewBox:'0 170 365 195'};return pose;
},[{phase:0,label:'双脚跟支撑、髋抬起'},{phase:.25,label:'右脚跟走出'},{phase:.5,label:'左脚跟走出、双腿延长'},{phase:.75,label:'右脚跟走回'}],6200);
export const frogPumpStudy=study('frog-pump','Frog Pump','蛙式臀桥','仰卧，双脚脚底相对、膝盖向两侧打开；肩背留地，收紧臀部抬髋，再缓慢放下。',p=>{
 const pose=singleLegGluteBridgeStudy.pose(p);pose.surfaceFeet=true;pose.exactSurfaceContours=true;pose.torsoCurve={pelvisUp:torsoFrameAt(pose,0).up,flexion:0};for(const[side,s]of SIDES)legTo(pose,side,v(s*.07,.053,.42),v(s,.18,.08),Z,v(s,0,0));pose.camera={yaw:28,pitch:30,viewBox:'30 175 310 190'};return pose;
},stages('脚底相对、双膝打开','保持膝外展抬髋','肩髋形成延长线'),3800);
export const supportedHipAirplaneStudy=study('supported-hip-airplane','Supported Hip Airplane','扶架髋飞机','左脚单腿承重、左手轻扶固定支架，躯干前倾、右腿向后延长；绕身体长轴开合骨盆，保持支撑腿稳定。',p=>{
 const a=cycle(p),up=unit(v(0,.55,.835)),pose=accessoryPose(body(v(-.10,.85,0),up,[v(-.20,.07,.05),v(.17,.07,0)])),j=pose.joints,pivot=j.leftHip,angle=-.12+.70*a,free=unit(v(0,.05,-1));j.rightKnee=add(j.rightHip,mul(free,BODY.thigh));foot(pose,'right',add(j.rightKnee,mul(free,BODY.shin)),free,unit(v(0,1,.05)));foot(pose,'left',j.leftAnkle);
 for(const name of Object.keys(j) as (keyof typeof j)[])if(!['leftHip','leftKnee','leftAnkle','leftToe'].includes(name))j[name]=add(pivot,rotateAbout(sub(j[name],pivot),up,angle));pose.footFrames!.right={forward:rotateAbout(pose.footFrames!.right!.forward,up,angle),normal:rotateAbout(pose.footFrames!.right!.normal,up,angle)};
 supportHand(pose,'left',v(-.30,1.05,.733),v(-1,-.3,.2));const frame=torsoFrameAt(pose,.5),d=unit(add(mul(frame.side,.65),mul(frame.up,-.75)));raiseArm(pose,'right',d,d);openHand(pose,'right',d,frame.front);pose.apparatus={rods:[rod('rail',v(-.50,1.032,.733),v(-.10,1.032,.733),.018),rod('post',v(-.42,.02,.733),v(-.42,1.032,.733)),rod('foot',v(-.62,.02,.733),v(-.22,.02,.733))]};pose.camera={yaw:52,pitch:19,viewBox:'-10 65 385 295'};return pose;
},stages('单腿前倾、手扶架','骨盆与胸廓一起打开','保持单腿、上侧髋展开'),4700);
export const hipFoundationStudies=[singleLegHipThrustStudy,hamstringWalkoutStudy,frogPumpStudy,supportedHipAirplaneStudy] as const;
