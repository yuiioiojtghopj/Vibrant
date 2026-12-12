import { add, BODY, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { cycle, SIDES, stages, study, Y, Z } from './expansion-common.js';
import { legTo, supportHand } from './bodyweight-common.js';
import { groundPose, openHand } from './mobility-common.js';
import { norm } from './plyometric-common.js';

export const stabilityBallStirThePotStudy=study('stability-ball-stir-the-pot','Stability Ball Stir the Pot','瑞士球搅锅','双前臂支撑在球上、前掌撑地，躯干维持长线；双前臂一起带球画小圆，再继续同向绕圈。',p=>{
 const angle=norm(p)*2*Math.PI,r=.30,circle=.06,ball=v(circle*Math.sin(angle),r,.50+circle*Math.cos(angle)),elbowY=r+Math.sqrt(.3550762700410456**2-.20**2),shoulderY=elbowY+Math.sqrt(BODY.upperArm**2-circle**2),pitch=-1.10,ankleY=-.19*Math.sin(pitch)+.07*Math.cos(pitch),legProjection=Math.sqrt(.868**2-.10**2),total=legProjection+BODY.torso,upY=(shoulderY-ankleY)/total,up=v(0,upY,Math.sqrt(1-upY*upY)),ankleZ=.386-total*up.z,pose=groundPose(add(v(0,ankleY,ankleZ),mul(up,legProjection)),up);
 for(const[side,s]of SIDES){legTo(pose,side,v(s*.20,ankleY,ankleZ),v(0,-1,0),v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));const elbow=v(ball.x+s*.20,elbowY,ball.z-.114);pose.joints[`${side}Elbow`]=elbow;pose.joints[`${side}Wrist`]=add(elbow,mul(Z,BODY.forearm));openHand(pose,side,Z,Y);}
 pose.balls=[{id:'stir-ball',center:ball,radius:r,rotation:(ball.z-.50)/r}];pose.camera={yaw:60,pitch:22,viewBox:'-55 70 480 295'};return pose;
},[{phase:0,label:'前臂支撑、球在前侧'},{phase:.25,label:'小圆移向右侧'},{phase:.5,label:'小圆收回近侧'},{phase:.75,label:'小圆移向左侧'}],4200);

function rotateX(p:Vec3,a:number){return v(p.x,p.y*Math.cos(a)-p.z*Math.sin(a),p.y*Math.sin(a)+p.z*Math.cos(a));}
const pikeR=.28,pikePitch=-1.10;
function pikeShoe(side:number){const radial=v(side*.25,Math.sqrt(1-.25**2),0),forward=add(mul(Z,Math.cos(pikePitch)),mul(radial,Math.sin(pikePitch))),normal=sub(mul(radial,Math.cos(pikePitch)),mul(Z,Math.sin(pikePitch))),ankle=sub(mul(radial,pikeR),sub(mul(forward,.19),mul(normal,.07)));return {radial,forward,normal,ankle};}
const pikeInitial=pikeShoe(1),pikeAnkleY=pikeR+pikeInitial.ankle.y,pikeLegProjection=Math.sqrt(.868**2-(pikeInitial.ankle.x-.10)**2),pikeLength=pikeLegProjection+.49,pikeUpY=(.604-pikeAnkleY)/pikeLength,pikeUp=v(0,pikeUpY,Math.sqrt(1-pikeUpY*pikeUpY)),pikeInitialAnkleZ=.50-pikeLength*pikeUp.z,pikeInitialBallZ=pikeInitialAnkleZ-pikeInitial.ankle.z,pikeInitialHipY=pikeAnkleY+pikeLegProjection*pikeUpY;
export const stabilityBallPikeStudy=study('stability-ball-pike','Stability Ball Pike','瑞士球屈髋收腹','双掌固定撑地，双脚前掌压球；伸直双腿抬高髋部，让球向手的方向滚动，再受控回到平板。',p=>{
 const a=cycle(p),hipY=pikeInitialHipY+(1.07-pikeInitialHipY)*a,hips=v(0,hipY,.50-Math.sqrt(.49**2-(.604-hipY)**2)),up=unit(sub(v(0,.604,.50),hips));
 const targetDistance=(travel:number)=>{const center=v(0,pikeR,pikeInitialBallZ+travel),ankle=add(center,rotateX(pikeInitial.ankle,travel/pikeR)),hip=add(hips,v(.10,0,0));return Math.hypot(ankle.x-hip.x,ankle.y-hip.y,ankle.z-hip.z);};let lo=0,hi=.4;for(let i=0;i<42;i++){const m=(lo+hi)/2;if(targetDistance(m)>.868)lo=m;else hi=m;}const travel=(lo+hi)/2,roll=travel/pikeR,ball=v(0,pikeR,pikeInitialBallZ+travel),pose:StudyPose=groundPose(hips,up);
 for(const[side,s]of SIDES){const initial=pikeShoe(s),ankle=add(ball,rotateX(initial.ankle,roll));legTo(pose,side,ankle,Y,rotateX(initial.forward,roll),rotateX(initial.normal,roll));supportHand(pose,side,v(s*.27,0,.55),v(s*.8,.15,-.6));}
 pose.balls=[{id:'pike-ball',center:ball,radius:pikeR,rotation:roll}];pose.camera={yaw:68,pitch:16,viewBox:'-65 65 495 300'};return pose;
},stages('双掌固定、双脚压球','保持伸腿抬髋滚球','髋部抬高成倒V'),4600);
export const ballStrengthStudies=[stabilityBallStirThePotStudy,stabilityBallPikeStudy] as const;
