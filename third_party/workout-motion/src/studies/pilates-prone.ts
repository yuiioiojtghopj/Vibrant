import { add, blend, BODY, dot, mul, sub, unit, v } from './rig.js';
import { arm, SIDES, study, X, Y, Z } from './expansion-common.js';
import { foot } from './bodyweight-common.js';
import { raiseArm } from './accessory-upper.js';
import { groundPose, openHand } from './mobility-common.js';
import { applyTorsoCurve, rotateAbout, torsoFrameAt } from './torso-curve.js';
import { norm, smooth } from './plyometric-common.js';
import { cleanChannel } from './clean.js';
import type { StudyPose } from './rig.js';
function proneMat(extension=.25){const pose=groundPose(v(0,.1161,0),Z);applyTorsoCurve(pose,{pelvisUp:Z,flexion:-extension});pose.groundContacts=[];pose.camera={yaw:66,pitch:22,viewBox:'-5 185 370 175'};return pose;}
function curlLeg(pose:StudyPose,side:'left'|'right',angle:number){const j=pose.joints;j[`${side}Knee`]=add(j[`${side}Hip`],v(0,0,-BODY.thigh));const d=v(0,Math.sin(angle),-Math.cos(angle));foot(pose,side,add(j[`${side}Knee`],mul(d,BODY.shin)),d,v(0,Math.cos(angle),Math.sin(angle)));}
export const pilatesSwimmingStudy=study('pilates-swimming','Pilates Swimming','普拉提游泳式','俯卧保持躯干延长，双臂向前、双腿向后伸展；对侧手脚交替小幅抬起，骨盆保持稳定。',p=>{
 const wave=Math.sin(norm(p)*2*Math.PI),pose=proneMat(.22);for(const[side,s]of SIDES){const lift=.12+.10*s*wave,leg=unit(v(s*.05,.12-.10*s*wave,-1));pose.joints[`${side}Knee`]=add(pose.joints[`${side}Hip`],mul(leg,BODY.thigh));foot(pose,side,add(pose.joints[`${side}Knee`],mul(leg,BODY.shin)),leg,unit(sub(Y,mul(leg,dot(Y,leg)))));const d=unit(v(s*.18,lift,1));raiseArm(pose,side,d,d);openHand(pose,side,d,Y);}pose.camera={yaw:67,pitch:22,viewBox:'-10 160 380 205'};return pose;
},[{phase:0,label:'俯卧、四肢延长'},{phase:.25,label:'右臂与左腿抬高'},{phase:.5,label:'平稳换侧'},{phase:.75,label:'左臂与右腿抬高'}],2000);
const singleKickBeats=cleanChannel([[0,0],[.20,1],[.32,.65],[.44,1],[.72,0],[1,0]]);
const doubleKickBeats=cleanChannel([[0,0],[.12,1],[.21,.65],[.30,1],[.39,.65],[.48,1],[.60,0],[1,0]]);
export const pilatesSingleLegKickStudy=study('pilates-single-leg-kick','Pilates Single Leg Kick','普拉提俯卧单腿踢','双前臂撑地、胸廓延长，保持大腿稳定；一侧屈膝把脚跟带向臀部后伸回，再换另一腿。',p=>{
 const t=norm(p),a=singleKickBeats((t% .5)*2),pose=proneMat(.60),j=pose.joints;for(const[side,s]of SIDES){curlLeg(pose,side,.10+1.70*((t<.5)===(side==='left')?a:0));const shoulder=j[`${side}Shoulder`],dy=.056-shoulder.y,elbow=add(shoulder,v(s*.14,dy,-Math.sqrt(BODY.upperArm**2-dy**2-.14**2)));j[`${side}Elbow`]=elbow;j[`${side}Wrist`]=add(elbow,mul(Z,BODY.forearm));(pose.handContacts??={})[side]={center:add(j[`${side}Wrist`],v(0,-.042,.05)),forward:Z,normal:Y};}return pose;
},[{phase:0,label:'前臂支撑、双腿延长'},{phase:.22,label:'左腿屈膝抬跟'},{phase:.5,label:'还原换腿'},{phase:.72,label:'右腿屈膝抬跟'}],4600);
export const pilatesDoubleLegKickStudy=study('pilates-double-leg-kick','Pilates Double Leg Kick','普拉提俯卧双腿踢','俯卧，双手在背后靠拢；双腿连续踢跟三次，再向后伸腿、抬胸伸臂，落下时换另一侧脸颊贴垫，重复三连踢。',p=>{
 const t=norm(p),q=(t% .5)*2,kick=doubleKickBeats(q),lift=q>=.60?Math.sin(Math.PI*(q-.60)/.40)**2:0,pose=proneMat(.15+.55*lift),j=pose.joints;
 const frame=torsoFrameAt(pose,1),neckUp=unit(blend(v(0,-.65,Math.sqrt(1-.65**2)),frame.up,lift)),headUp=unit(blend(Z,frame.up,lift)),roll=(t<.5?1:-1)*Math.PI/2*Math.cos(Math.PI*smooth((q-.60)/.40));
 j.neck=add(frame.center,mul(neckUp,.115));j.head=add(j.neck,mul(headUp,.12));pose.headSide=rotateAbout(X,headUp,roll);
 for(const[side,s]of SIDES){curlLeg(pose,side,.10+1.65*kick);const center=v(s*.052,.30+.13*lift,-.03-.10*lift);arm(j,side,add(center,v(0,.024,.05)),v(s,.5,-1));openHand(pose,side,mul(Z,-1),Y);pose.handContacts![side]!.center=center;}pose.camera={yaw:65,pitch:22,viewBox:'0 150 360 215'};return pose;
},[{"phase":0,"label":"一侧脸颊贴垫、双手背后"},{"phase":0.06,"label":"双腿第一踢"},{"phase":0.15,"label":"双腿第二踢"},{"phase":0.24,"label":"双腿第三踢"},{"phase":0.4,"label":"伸腿、抬胸后伸双臂"},{"phase":0.5,"label":"换另一侧脸颊贴垫"},{"phase":0.74,"label":"再次完成三连踢"},{"phase":0.9,"label":"再次伸腿抬胸"}],7200);
export const pronePilatesStudies=[pilatesSwimmingStudy,pilatesSingleLegKickStudy,pilatesDoubleLegKickStudy] as const;
