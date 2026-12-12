import { add, blend, BODY, cross, mul, sub, unit, v } from './rig.js';
import { arm, body, SIDES, study, X, Y, Z } from './expansion-common.js';
import { foot, supportHand } from './bodyweight-common.js';
import { accessoryGrip, accessoryPose, raiseArm } from './accessory-upper.js';
import { pad, rod } from './machine-common.js';
import { applyTorsoCurve } from './torso-curve.js';
import { openHand } from './mobility-common.js';

export const standingQuadricepsStretchStudy=study('standing-quadriceps-stretch','Standing Quadriceps Stretch','站姿股四头肌伸展','左手扶架、左脚承重，右膝向下，右手握住同侧脚踝使脚跟靠近臀部，稳定保持。',()=>{
 const pose=accessoryPose(),j=pose.joints;applyTorsoCurve(pose,{pelvisUp:Y,flexion:0,lateral:.38});j.rightKnee=add(j.rightHip,mul(unit(v(0,-1,-.04)),BODY.thigh));const ankle=add(j.rightKnee,mul(v(0,Math.sqrt(1-.43**2),-.43),BODY.shin));foot(pose,'right',ankle,v(0,-.43,-Math.sqrt(1-.43**2)),v(0,Math.sqrt(1-.43**2),-.43));
 const along=unit(sub(j.rightKnee,ankle)),normal=add(mul(X,Math.cos(-Math.PI/9)),mul(unit(cross(along,X)),Math.sin(-Math.PI/9))),center=add(add(ankle,mul(along,.12)),mul(normal,.08)),wrist=add(center,mul(along,-.05));arm(j,'right',wrist,v(1,-.3,-.3));openHand(pose,'right',along,normal);const grip=v(-.53,1.23,.18);accessoryGrip(pose,'left',grip,Y,v(-1,-.4,.2));pose.apparatus={rods:[rod('support-post',v(-.53,.025,.18),v(-.53,1.45,.18)),rod('support-base',v(-.73,.025,.18),v(-.33,.025,.18))]};pose.camera={yaw:67,pitch:10,viewBox:'-35 -15 430 380'};return pose;
},[{phase:0,label:'扶架、握踝屈膝保持'}],4200,true);

export const wallCalfStretchStudy=study('wall-calf-stretch','Wall Calf Stretch','扶墙小腿伸展','双掌扶墙，前膝弯曲、后膝近伸直，后脚跟留在地面，保持小腿后侧伸展。',()=>{
 const pose=accessoryPose(body(v(0,.815,.09),unit(v(0,1,.30)),[v(-.15,.07,-.35),v(.15,.07,.34)]));
 for(const[side,s]of SIDES){foot(pose,side,pose.joints[`${side}Ankle`]);supportHand(pose,side,v(s*.25,1.31,.64),v(s,-.3,.1),Y,mul(Z,-1));}
 pose.apparatus={pads:[{...pad('wall',v(0,1,.64),Y,2,1.05,mul(Z,-1),X,.035),backdrop:true}]};pose.camera={yaw:74,pitch:9,viewBox:'-35 -15 445 380'};return pose;
},[{phase:0,label:'后膝伸展、后脚跟落地保持'}],4200,true);

export const doorwayChestStretchStudy=study('doorway-chest-stretch','Doorway Chest Stretch','门框胸部伸展','双前臂沿门框支撑，胸部稍向前打开，肩部保持自然高度，稳定停留。',()=>{
 const pose=accessoryPose(),j=pose.joints;for(const[side,s]of SIDES){raiseArm(pose,side,unit(v(s*.85,-.1,-.52)),Y);const wrist=j[`${side}Wrist`];(pose.handContacts??={})[side]={center:add(wrist,v(0,.05,-.041)),forward:Y,normal:Z};}
 const x=Math.abs(j.rightElbow.x),z=j.rightElbow.z-.055;pose.apparatus={pads:[pad('left-jamb',v(-x,1,z),Y,2,.12,Z,X,.055),pad('right-jamb',v(x,1,z),Y,2,.12,Z,X,.055),pad('door-header',v(0,1.95,z),X,2*x+.12,.10,Z,Y,.055)]};pose.camera={yaw:40,pitch:10,viewBox:'-40 -25 445 395'};return pose;
},[{phase:0,label:'前臂扶框、胸部打开保持'}],4200,true);

export const crossBodyShoulderStretchStudy=study('cross-body-shoulder-stretch','Cross-Body Shoulder Stretch','横臂肩后侧伸展','右臂横过胸前，左掌从下方扶住右上臂，保持双肩下沉，不推压肘关节。',()=>{
 const pose=accessoryPose(),j=pose.joints;arm(j,'right',v(-.30,1.36,.25),v(0,.2,1));openHand(pose,'right',unit(v(-1,0,.15)),Y);
 const center=add(blend(j.rightShoulder,j.rightElbow,.80),v(0,-.076,0)),wrist=add(center,v(-.05,0,0));arm(j,'left',wrist,v(-1,-.5,.2));openHand(pose,'left',X,mul(Y,-1));pose.camera={yaw:22,pitch:10,viewBox:'-25 -10 410 375'};return pose;
},[{phase:0,label:'横臂、扶住上臂保持'}],4200,true);

export const overheadTricepsStretchStudy=study('overhead-triceps-stretch','Overhead Triceps Stretch','过顶肱三头肌伸展','右上臂向上，屈肘让手落到上背后方；左手轻扶右上臂接近肘部，稳定保持。',()=>{
 const pose=accessoryPose(),j=pose.joints;raiseArm(pose,'right',unit(v(.20,.98,.05)),unit(v(-.10,-.67,-.74)));openHand(pose,'right',unit(v(0,-1,-.2)),Z);
 const target=add(j.rightElbow,v(-.015,.015,.053));arm(j,'left',target,v(-1,0,2));openHand(pose,'left',X,Z);pose.camera={yaw:-40,pitch:10,viewBox:'-35 -35 430 400'};return pose;
},[{phase:0,label:'单臂过顶屈肘、另一手轻扶保持'}],4200,true);

export const wristFlexorStretchStudy=study('wrist-flexor-stretch','Wrist Flexor Stretch','腕屈肌伸展','左臂向前近伸直，手指朝上、腕部后伸，右掌轻扶左掌，保持稳定伸展。',()=>{
 const pose=accessoryPose();applyTorsoCurve(pose,{pelvisUp:Y,flexion:0,twist:-.20});arm(pose.joints,'left',v(.03,1.38,.498),v(-.3,-.2,.3));openHand(pose,'left',Y,Z);
 const center=add(pose.handContacts!.left!.center,v(0,.06,.028)),wrist=add(center,v(0,.05,0));arm(pose.joints,'right',wrist,v(1,.4,.2));openHand(pose,'right',mul(Y,-1),mul(Z,-1));pose.camera={yaw:47,pitch:11,viewBox:'-35 -10 425 375'};return pose;
},[{phase:0,label:'腕后伸、对侧掌轻扶保持'}],4200,true);
export const standingFlexibilityStudies=[standingQuadricepsStretchStudy,wallCalfStretchStudy,doorwayChestStretchStudy,crossBodyShoulderStretchStudy,overheadTricepsStretchStudy,wristFlexorStretchStudy] as const;
