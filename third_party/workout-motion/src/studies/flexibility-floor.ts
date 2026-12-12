import { add, bendJoint, BODY, mul, unit, v } from './rig.js';
import { arm, SIDES, study, X, Y, Z } from './expansion-common.js';
import { foot, supportHand } from './bodyweight-common.js';
import { straightLeg, supineCore } from './core-common.js';
import { accessoryGrip } from './accessory-upper.js';
import { applyTorsoCurve } from './torso-curve.js';
import { shoeGeometry } from './feet.js';
import { clothFloor, groundPose, openHand } from './mobility-common.js';
import { sagittalLegFloor } from './floor-contact.js';

export const childsPoseStudy=study('childs-pose',"Child’s Pose",'婴儿式','双膝跪地后坐，躯干向前伏低，双掌向前伸展并保持，头颈沿身体延长。',()=>{
 const thigh=v(0,.236/BODY.thigh,-Math.sqrt(1-(.236/BODY.thigh)**2)),shin=v(0,.10,-Math.sqrt(BODY.shin**2-.10**2)),kneeY=.0002-sagittalLegFloor(mul(thigh,BODY.thigh),v(0,0,0),shin),knee=v(0,kneeY,-.30),hips=add(knee,mul(thigh,BODY.thigh)),pose=groundPose(hips,v(0,-.24,Math.sqrt(1-.24**2)));
 for(const[side,s]of SIDES){pose.joints[`${side}Knee`]=add(knee,v(s*.10,0,0));foot(pose,side,add(pose.joints[`${side}Knee`],shin),v(0,-.3,-Math.sqrt(.91)),v(0,Math.sqrt(.91),-.3));supportHand(pose,side,v(s*.24,0,.38),v(s,-.1,.2));}
 const shoulders=mul(add(pose.joints.leftShoulder,pose.joints.rightShoulder),.5);pose.joints.neck=add(shoulders,mul(Z,.115));pose.joints.head=add(pose.joints.neck,mul(Z,.120));pose.camera={yaw:70,pitch:18,viewBox:'-45 130 460 225'};return pose;
},[{phase:0,label:'后坐前伏、双掌前伸保持'}],4200,true);

export const cobraStretchStudy=study('cobra-stretch','Cobra Stretch','眼镜蛇式伸展','骨盆和下肢朝下保持支撑，双掌在肩旁撑地，胸廓向前上方展开，颈部随胸廓延长。',()=>{
 const pose=groundPose(v(0,.1161,0),Z);applyTorsoCurve(pose,{pelvisUp:v(0,-.045,Math.sqrt(1-.045**2)),flexion:-1.08});
 for(const[side,s]of SIDES){straightLeg(pose,side,v(0,-.0529, -Math.sqrt(1-.0529**2)),Y);supportHand(pose,side,v(s*.25,0,.30),v(s,-.2,-.4));}
 pose.camera={yaw:70,pitch:17,viewBox:'-55 110 475 250'};return pose;
},[{phase:0,label:'骨盆接地、胸廓展开保持'}],4200,true);

export const downwardFacingDogStudy=study('downward-facing-dog','Downward-Facing Dog','下犬式','双掌与双脚稳定支撑，髋向上抬成倒V形，双膝近伸直、手臂延长，保持姿势。',()=>{
 const h=.88,hips=v(0,h,-.85+Math.sqrt(.868**2-(h-.07)**2)),up=v(0,-.67,Math.sqrt(1-.67**2)),pose=groundPose(hips,up);
 for(const[side,s]of SIDES){const ankle=v(s*.15,.07,-.85);pose.joints[`${side}Knee`]=bendJoint(pose.joints[`${side}Hip`],ankle,BODY.thigh,BODY.shin,Z);foot(pose,side,ankle);const shoulder=pose.joints[`${side}Shoulder`],palmZ=shoulder.z+Math.sqrt(.585**2-(shoulder.y-.038)**2-.03**2)+.05;supportHand(pose,side,v(s*.23,0,palmZ),v(s,-.2,.2));}
 pose.camera={yaw:70,pitch:13,viewBox:'-45 80 465 280'};return pose;
},[{phase:0,label:'倒V支撑、髋向上延长'}],4200,true);

export const supineFigureFourStretchStudy=study('supine-figure-four-stretch','Supine Figure-Four Stretch','仰卧4字臀部伸展','仰卧，一侧脚踝搭在另一侧大腿上，双手从下方抱住支撑腿，使髋部保持4字姿态。',()=>{
 const pose=supineCore(),j=pose.joints,leftKnee=add(j.leftHip,mul(unit(v(0,.95,-.31)),BODY.thigh));j.leftKnee=leftKnee;foot(pose,'left',add(leftKnee,mul(unit(v(0,-.15,1)),BODY.shin)),Y,v(0,0,-1));
 const ankle=add(add(j.leftHip,mul(unit(v(0,.95,-.31)),BODY.thigh*.50)),mul(unit(v(0,.31,.95)),.170));j.rightKnee=bendJoint(j.rightHip,ankle,BODY.thigh,BODY.shin,X);foot(pose,'right',ankle,mul(X,-1),unit(v(0,.31,.95)));
 for(const[side,s]of SIDES){const along=unit(v(0,.95,-.31)),radial=v(s,0,0),forward=add(mul(along,Math.cos(Math.PI/9)),mul(radial,-Math.sin(Math.PI/9))),normal=add(mul(radial,Math.cos(Math.PI/9)),mul(along,Math.sin(Math.PI/9))),center=add(add(j.leftHip,mul(along,BODY.thigh*.55)),mul(radial,.1163)),wrist=add(center,mul(forward,-.05));arm(j,side,wrist,v(s,.3,-1));openHand(pose,side,forward,normal);}
 pose.shorts={hipFlexion:true,anchoredWaist:true,continuousYoke:true};pose.surfaceFeet=true;pose.exactSurfaceContours=true;pose.localOcclusion={hips:true,elbows:true};pose.camera={yaw:46,pitch:26,viewBox:'-35 105 440 250'};return pose;
},[{phase:0,label:'踝搭对侧大腿、双手轻抱保持'}],4200,true);

export const seatedButterflyStretchStudy=study('seated-butterfly-stretch','Seated Butterfly Stretch','坐姿蝴蝶式','坐在地面，双脚脚底相对、双膝向两侧展开，双手扶足，躯干轻微前倾保持。',()=>{
 const up=unit(v(0,1,.46)),pose=groundPose(v(0,.14,0),up),position=(height:number)=>{
  for(const[side,s]of SIDES){pose.joints[`${side}Hip`]=v(s*.10,height,0);const ankle=v(s*.07,.055,.48);foot(pose,side,ankle,Z,v(s,0,0));pose.joints[`${side}Knee`]=bendJoint(pose.joints[`${side}Hip`],ankle,BODY.thigh,BODY.shin,v(s,.08,.08));}applyTorsoCurve(pose,{pelvisUp:up,flexion:0});
 };let lo=-.02,hi=.25;for(let i=0;i<36;i++){const h=(lo+hi)/2;position(h);if(clothFloor(pose)<.0002)lo=h;else hi=h;}position((lo+hi)/2);
 for(const[side,s]of SIDES){supportHand(pose,side,v(s*.07,.108,.55),v(s,.4,.1),Z,Y);}
 pose.camera={yaw:12,pitch:24,viewBox:'-30 110 430 250'};return pose;
},[{phase:0,label:'脚底相对、双膝自然展开保持'}],4200,true);

export const supineHamstringStretchStudy=study('supine-hamstring-stretch','Supine Hamstring Stretch with Strap','仰卧拉带腘绳肌伸展','仰卧，右腿近伸直抬起，拉带绕过前脚掌，双手握住两端保持；另一脚踩地。',()=>{
 const pose=supineCore();straightLeg(pose,'right',unit(v(0,.98,.20)));const shoe=shoeGeometry(pose,'right'),edges=[shoe.point(.10,-.058,.012),shoe.point(.10,.058,.012)];
 for(const[i,[side,s]]of SIDES.entries()){const center=v(s*.23,.39,-.02);accessoryGrip(pose,side,center,X,v(s,.4,-.2));(pose.apparatus??={}).cables=[...pose.apparatus?.cables??[],{id:side+'-strap',a:center,b:edges[i]}];}
 pose.apparatus!.cables=[...pose.apparatus!.cables!,{id:'strap-under-sole',a:edges[0],b:edges[1]}];pose.shorts={hipFlexion:true,anchoredWaist:true,continuousYoke:true};pose.surfaceFeet=true;pose.exactSurfaceContours=true;pose.localOcclusion={hips:true,elbows:true,handheld:true};pose.camera={yaw:60,pitch:18,viewBox:'-45 45 460 315'};return pose;
},[{phase:0,label:'拉带绕足底、抬腿保持'}],4200,true);
export const floorFlexibilityStudies=[childsPoseStudy,cobraStretchStudy,downwardFacingDogStudy,supineFigureFourStretchStudy,seatedButterflyStretchStudy,supineHamstringStretchStudy] as const;
