import { add, bendJoint, BODY, mul, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { body, cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { foot, forefootFrame, supportHand } from './bodyweight-common.js';
import { grip, pad, rod } from './machine-common.js';
import { accessoryPose } from './accessory-upper.js';
import { TORSO_SECTIONS } from './torso-curve.js';

function straps(pose:StudyPose,anchors:[Vec3,Vec3],handles:[Vec3,Vec3],press=false){
 const span=Math.max(.62,Math.abs(anchors[0].x)+.10);
 pose.apparatus={rods:[rod('suspension-crossbar',v(-span,anchors[0].y,anchors[0].z),v(span,anchors[0].y,anchors[0].z)),rod('suspension-post',v(-span,.025,anchors[0].z),v(-span,anchors[0].y,anchors[0].z))],cables:[]};
 for(const[i,[side,s]]of SIDES.entries()){
  const h=handles[i],top=add(h,v(press?s*.10:0,.20,press?-.18:.08));grip(pose,side,h,X,v(s*.8,-.5,.15));
  pose.apparatus.rods=[...pose.apparatus.rods!,rod(side+'-suspension-grip',add(h,v(-.10,0,0)),add(h,v(.10,0,0)),.012),...[-1,1].map(edge=>rod(side+'-handle-frame-'+edge,add(h,v(edge*.10,0,0)),press?add(h,v(edge*.10,.20,-.18)):top,.008)),...(press?[rod(side+'-handle-frame-top',add(h,v(-.10,.20,-.18)),add(h,v(.10,.20,-.18)),.008)]:[])];
  pose.apparatus.cables=[...pose.apparatus.cables!,{id:side+'-strap',a:anchors[i],b:top}];
 }
}
export const suspensionRowStudy=study('suspension-row','Suspension Row','悬吊划船','面对固定锚点、脚跟稳定，身体近成直线后倾；屈肘把胸拉向手柄，绳带始终绷紧。',p=>{
 const a=cycle(p),theta=.43+.35*a,up=v(0,Math.sin(theta),-Math.cos(theta)),pitch=.5,forward=v(0,Math.sin(pitch),Math.cos(pitch)),normal=v(0,Math.cos(pitch),-Math.sin(pitch)),ankle=add(v(0,0,.65),add(mul(forward,.065),mul(normal,.07))),hips=add(ankle,mul(up,.868)),pose=accessoryPose(body(hips,up,[add(ankle,v(-.14,0,0)),add(ankle,v(.14,0,0))],Y));
 const y=1.25-.12*a,z=-.08-Math.sqrt(.80**2-(2.0-y-.20)**2-.03**2);straps(pose,[v(-.28,2.0,0),v(.28,2.0,0)],[v(-.25,y,z),v(.25,y,z)]);for(const[side]of SIDES)foot(pose,side,pose.joints[`${side}Ankle`],forward,normal);pose.camera={yaw:65,pitch:12,viewBox:'-70 -10 500 385'};return pose;
},stages('后倾伸臂、脚跟固定','屈肘拉近胸部','肘靠体侧'),4200);
export const suspensionChestPressStudy=study('suspension-chest-press','Suspension Chest Press','悬吊推胸','背向固定锚点，双手持悬吊柄；前掌稳定、身体整体前倾屈肘，再推柄伸臂返回。',p=>{
 const a=cycle(p),theta=.90-.35*a,up=v(0,Math.sin(theta),Math.cos(theta)),f=forefootFrame(-.85),ankle=v(0,f.height,-.65),hips=add(ankle,mul(up,.868)),pose=accessoryPose(body(hips,up,[add(ankle,v(-.15,0,0)),add(ankle,v(.15,0,0))],v(0,-1,0)));
 // Project the fixed strap and shoulder-to-grip span into the handle plane.
 const shoulder=pose.joints.rightShoulder,span=.638-.253*a;
 const {y,z}=bendJoint(v(.28,shoulder.y,shoulder.z),v(.28,1.8,-.63),
   Math.sqrt(span**2-(.28-shoulder.x)**2),Math.sqrt(1.60**2-.47**2),v(0,-1,.25));
 straps(pose,[v(-.85,2.0,-.81),v(.85,2.0,-.81)],[v(-.28,y,z),v(.28,y,z)],true);for(const[side]of SIDES)foot(pose,side,pose.joints[`${side}Ankle`],f.forward,f.normal);pose.camera={yaw:65,pitch:12,viewBox:'-70 -10 500 385'};return pose;
},stages('前倾伸臂支撑','整身下降、屈肘','胸部靠近手柄后推回'),4300);
/** Intersection of the fixed shin and fixed suspension strap circles in the sagittal plane. */
function suspendedAnkle(knee:Vec3,anchor:Vec3,length:number):Vec3 {
 const target=add(anchor,v(0,.07,.065)),dy=target.y-knee.y,dz=target.z-knee.z,d=Math.hypot(dy,dz),r=Math.sqrt(BODY.shin**2-.04**2),along=(r*r-length*length+d*d)/(2*d),height=Math.sqrt(Math.max(0,r*r-along*along));
 return v(.14,knee.y+dy*along/d-dz*height/d,knee.z+dz*along/d+dy*height/d);
}
export const suspensionHamstringCurlStudy=study('suspension-hamstring-curl','Suspension Hamstring Curl','悬吊腿弯举','肩背和双掌撑地，双脚后跟在悬吊承托内；抬髋屈膝拉近脚跟，再伸腿返回，绳带长度固定。',p=>{
 const a=cycle(p),theta=.20+.22*a,thighAngle=.20+.70*a,thigh=v(0,Math.sin(thighAngle),Math.cos(thighAngle)),up=v(0,-Math.sin(theta),-Math.cos(theta)),hipY=Math.max(...TORSO_SECTIONS.map(([t,,depth])=>t*BODY.torso*Math.sin(theta)+depth*Math.cos(theta))),hips=v(0,hipY,-.50+BODY.torso*Math.cos(theta)),knee=add(hips,mul(thigh,BODY.thigh)),anchor=v(0,1.90,1.18),ankle=suspendedAnkle(knee,anchor,1.72),pose=accessoryPose(body(hips,up,[v(-.14,ankle.y,ankle.z),ankle],Y));pose.torsoCurve={pelvisUp:up,flexion:0};
 const j=pose.joints,shoulders=mul(add(j.leftShoulder,j.rightShoulder),.5),rise=.1151-shoulders.y;j.neck=add(shoulders,v(0,rise,-Math.sqrt(.115**2-rise**2)));j.head=add(j.neck,v(0,-.017,-Math.sqrt(.12**2-.017**2)));
 pose.apparatus={rods:[rod('suspension-crossbar',v(-.56,anchor.y,anchor.z),v(.56,anchor.y,anchor.z)),rod('suspension-post',v(-.56,.025,anchor.z),v(-.56,anchor.y,anchor.z))],pads:[],cables:[]};
 for(const[side,s]of SIDES){j[`${side}Knee`]=add(j[`${side}Hip`],mul(thigh,BODY.thigh));foot(pose,side,j[`${side}Ankle`],Z,Y);supportHand(pose,side,v(s*.29,0,-.03),v(s,.25,.2));const heel=add(j[`${side}Ankle`],v(0,-.07,-.065));pose.apparatus.pads=[...pose.apparatus.pads!,pad(side+'-heel-cradle',add(heel,v(0,0,.025)),Z,.16,.18,Y,X,.018)];for(const edge of [-1,1])pose.apparatus.cables=[...pose.apparatus.cables!,{id:side+'-cradle-strap-'+edge,a:add(anchor,v(s*.14,0,0)),b:add(heel,v(edge*.09,0,0))}];}
 pose.camera={yaw:110,pitch:17,viewBox:'-75 -5 510 375'};return pose;
},stages('脚跟悬吊、双腿伸远','屈膝拉近脚跟','保持抬髋、绳带绷紧'),4600);
export const suspensionAccessoryStudies=[suspensionRowStudy,suspensionChestPressStudy,suspensionHamstringCurlStudy] as const;
