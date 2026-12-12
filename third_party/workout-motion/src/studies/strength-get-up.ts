import { add, bendJoint, blend, BODY, cross, dot, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { SIDES, study, X, Y, Z } from './expansion-common.js';
import { foot, legTo } from './bodyweight-common.js';
import { shoeGeometry } from './feet.js';
import { groundPose, openHand } from './mobility-common.js';
import { applyTorsoCurve, rotateAbout, torsoFrameAt } from './torso-curve.js';
import { grip } from './machine-common.js';
import { bellAtGrip } from './kettlebell-geometry.js';
import { norm, smooth } from './plyometric-common.js';

interface GetUpFrame {hip:Vec3;up:Vec3;roll:number;left:Vec3;pitch:number;pole:Vec3}
function across(up:Vec3,roll:number){return rotateAbout(unit(sub(X,mul(up,up.x))),up,roll);}
const rightFoot=v(.22,.07,.45),rearPitch=-1.05,rearHeight=-.19*Math.sin(rearPitch)+.07*Math.cos(rearPitch),rearKnee=v(-.16,.044,-.06),rearAnkle=add(rearKnee,v(0,rearHeight-rearKnee.y,-Math.sqrt(BODY.shin**2-(rearHeight-rearKnee.y)**2))),sweepUp=unit(v(-.65,.18,-.738)),sweepThigh=unit(v(.25,.87,.4)),sweepHip=add(add(rearKnee,mul(sweepThigh,BODY.thigh)),mul(across(sweepUp,0),BODY.hipHalf));
const frames:GetUpFrame[]=[
 {hip:v(0,.1161,.15),up:v(0,Math.sin(.023200303690842472),-Math.cos(.023200303690842472)),roll:0,left:v(-.20,.065,.99),pitch:Math.PI/2,pole:Y},
 {hip:v(0,.20,.15),up:unit(v(0,.35,-Math.sqrt(1-.35**2))),roll:-.25,left:v(-.20,.065,.99),pitch:Math.PI/2,pole:Y},
 {hip:v(.10,.14,.20),up:unit(v(-.08,.88,-.47)),roll:0,left:v(-.20,.065,.99),pitch:Math.PI/2,pole:Y},
 {hip:v(.08,.43,.18),up:unit(v(-.2,.20,-.96)),roll:0,left:v(-.25,.10,.88),pitch:1.25,pole:unit(v(-1,1,0))},
 {hip:sweepHip,up:sweepUp,roll:0,left:rearAnkle,pitch:rearPitch,pole:mul(sweepThigh,-1)},
 {hip:add(rearKnee,v(.10,BODY.thigh,0)),up:Y,roll:0,left:rearAnkle,pitch:rearPitch,pole:mul(Y,-1)},
 {hip:v(-.05,.78,.02),up:Y,roll:0,left:rearAnkle,pitch:rearPitch,pole:Z},
 {hip:v(0,.925,.45),up:Y,roll:0,left:v(-.18,.07,.45),pitch:0,pole:Z},
];
function kneeBendAngle(f:GetUpFrame){const hip=sub(f.hip,mul(across(f.up,f.roll),BODY.hipHalf)),axis=unit(sub(f.left,hip)),u=unit(sub(Y,mul(axis,axis.y))),w=cross(axis,u),knee=bendJoint(hip,f.left,BODY.thigh,BODY.shin,f.pole),relative=sub(knee,hip),radial=sub(relative,mul(axis,dot(relative,axis)));return Math.atan2(dot(radial,w),dot(radial,u));}
function frameShoulder(f:GetUpFrame,side:number){return add(add(f.hip,mul(f.up,BODY.torso)),mul(across(f.up,f.roll),side*BODY.shoulderHalf));}
const bShoulder=frameShoulder(frames[1],-1),bElbow=add(bShoulder,v(-Math.sqrt(BODY.upperArm**2-(bShoulder.y-.056)**2),.056-bShoulder.y,0)),bWrist=add(bElbow,mul(Z,BODY.forearm)),palmWrist=v(bWrist.x,.038,bWrist.z),aShoulder=frameShoulder(frames[0],-1),aElbow=add(aShoulder,v(-Math.sqrt(BODY.upperArm**2-(aShoulder.y-.056)**2-.10**2),.056-aShoulder.y,.10)),aWrist=add(aElbow,mul(Z,BODY.forearm));
function minimumAnkleY(pitch:number){const probe=groundPose(v(0,.5,0));foot(probe,'left',v(0,0,0),v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));return -Math.min(...shoeGeometry(probe,'left').points.map(p=>p.y));}
function uprightBell(pose:StudyPose){const shoulder=pose.joints.rightShoulder;grip(pose,'right',add(shoulder,v(.012,.6398,0)),X,v(1,0,-.25));const h=pose.handholds!.right!,reach=unit(sub(pose.joints.rightWrist,pose.joints.rightElbow)),outward=unit(sub(X,mul(reach,reach.x))),down=add(mul(outward,.746),mul(reach,-Math.sqrt(1-.746**2))),hint=cross(reach,outward),axis=unit(sub(hint,mul(down,dot(hint,down))));h.axis=axis;h.grip='pronated';h.palmNormal=mul(unit(cross(axis,reach)),-1);h.thumb=axis;pose.kettlebells=[bellAtGrip('get-up',h.center,axis,down)];}
export const kettlebellTurkishGetUpStudy=study('kettlebell-turkish-get-up','Kettlebell Turkish Get-Up','壶铃土耳其起立','右臂持铃朝上，从仰卧转到左肘、左掌支撑，抬髋扫腿到半跪后站起，再按相反顺序回到仰卧。',p=>{
 const t=norm(p),travel=(t<=.5?t:1-t)*14,index=Math.min(6,Math.floor(travel)),q=smooth(travel-index),a=frames[index],b=frames[index+1],up=unit(blend(a.up,b.up,q)),roll=a.roll+(b.roll-a.roll)*q,side=across(up,roll);let hips=blend(a.hip,b.hip,q),left=blend(a.left,b.left,q),pitch=a.pitch+(b.pitch-a.pitch)*q,pole=unit(blend(a.pole,b.pole,q));
 if(index===2)left.y+=.12*Math.sin(Math.PI*q)**2;
 if(index===3){left.x-=.30*Math.sin(Math.PI*q)**2;left.y+=.23*Math.sin(Math.PI*q)**2+.004*Math.sin(Math.PI*q);left.y=Math.max(left.y,minimumAnkleY(pitch)+.0005*Math.sin(Math.PI*q)**2);const hip=sub(hips,mul(side,BODY.hipHalf)),axis=unit(sub(left,hip)),u=unit(sub(Y,mul(axis,axis.y))),w=cross(axis,u),theta=kneeBendAngle(frames[3])+(kneeBendAngle(frames[4])-kneeBendAngle(frames[3]))*q;pole=add(mul(u,Math.cos(theta)),mul(w,Math.sin(theta)));}
 if(index===4){hips=add(add(rearKnee,mul(unit(blend(sweepThigh,Y,q)),BODY.thigh)),mul(side,BODY.hipHalf));pole=mul(unit(blend(sweepThigh,Y,q)),-1);}
 if(index===6)left.y=-.19*Math.sin(pitch)+.07*Math.cos(pitch)+.18*Math.sin(Math.PI*q)**2;
 const pose=groundPose(hips,up),j=pose.joints;for(const[name,s]of SIDES)j[`${name}Hip`]=add(hips,mul(side,s*BODY.hipHalf));applyTorsoCurve(pose,{pelvisUp:up,flexion:0});
 legTo(pose,'left',left,pole,v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));
 legTo(pose,'right',rightFoot,unit(blend(Y,Z,smooth(Math.min(1,travel/5)))));
 let wrist:Vec3,elbowPole:Vec3;
 if(index===0){wrist=blend(aWrist,bWrist,q);elbowPole=blend(sub(aElbow,aShoulder),sub(bElbow,bShoulder),q);}
 else if(index===1){wrist=blend(bWrist,palmWrist,q);elbowPole=blend(sub(bElbow,bShoulder),v(-1,-.3,.1),q);}
 else if(index<4){wrist=palmWrist;elbowPole=v(-1,-.3,.1);}
 else {const free=v(-.08,-.55,.10),release=sub(palmWrist,frameShoulder(frames[4],-1)),relative=index===4?blend(release,free,q):free;wrist=add(j.leftShoulder,relative);elbowPole=index===4?blend(v(-1,-.3,.1),v(-1,-.4,.1),q):v(-1,-.4,.1);}
 j.leftWrist=wrist;j.leftElbow=bendJoint(j.leftShoulder,wrist,BODY.upperArm,BODY.forearm,elbowPole);if(index===0){const shoulder=j.leftShoulder,r=Math.sqrt(BODY.upperArm**2-(shoulder.y-.056)**2),flat=bendJoint(v(shoulder.x,0,shoulder.z),v(wrist.x,0,wrist.z),r,BODY.forearm,v(-1,0,0));j.leftElbow=v(flat.x,.056,flat.z);}
 const handRelease=index<4?0:index===4?q:1,reach=unit(sub(wrist,j.leftElbow)),forward=unit(blend(Z,reach,handRelease)),normal=unit(blend(Y,mul(X,-1),handRelease));openHand(pose,'left',forward,normal);const palmDrop=index===0?.042:index===1?.042-.018*q:.024*(1-handRelease);pose.handContacts!.left!.center=sub(pose.handContacts!.left!.center,mul(Y,palmDrop));
 const thorax=torsoFrameAt(pose,1),headAdjust=1-smooth(Math.max(0,Math.min(1,travel)));j.neck=add(thorax.center,mul(rotateAbout(thorax.up,thorax.side,-.1309489243293514*headAdjust),.115));j.head=add(j.neck,mul(rotateAbout(thorax.up,thorax.side,-.16534516363821194*headAdjust),.120));
 uprightBell(pose);pose.groundContacts=[];pose.camera={yaw:48,pitch:16,viewBox:'25 45 260 315'};return pose;
},[{phase:0,label:'仰卧、右臂朝上'},{phase:1/14,label:'滚到左前臂支撑'},{phase:2/14,label:'左掌撑起'},{phase:3/14,label:'抬髋成桥'},{phase:4/14,label:'左腿扫入、膝落地'},{phase:5/14,label:'直起半跪'},{phase:6/14,label:'分腿起身'},{phase:.5,label:'双足站稳'},{phase:9/14,label:'后撤回半跪'},{phase:11/14,label:'掌撑并反向扫腿'},{phase:13/14,label:'下肘、滚回仰卧'}],16000);
export const getUpStrengthStudies=[kettlebellTurkishGetUpStudy] as const;
