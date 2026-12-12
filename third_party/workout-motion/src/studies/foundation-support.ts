import { add, BODY, mul, unit, v } from './rig.js';
import { cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { foot, forefootFrame, legTo, supportHand } from './bodyweight-common.js';
import { groundPose } from './mobility-common.js';
import { grip, rod } from './machine-common.js';
import { hangingKneeRaise } from './core-upright.js';

export const declinePushUpStudy=study('decline-push-up','Decline Push-up','下斜俯卧撑','双脚前掌支撑在固定低台上，双掌撑地；身体保持延长，屈肘下放胸部，再推回高位。',p=>{
 const a=cycle(p),shoe=forefootFrame(-1.10),ankleY=.28+shoe.height,rise=(.59-.28*a-ankleY)/1.358,up=v(0,rise,Math.sqrt(1-rise*rise)),pose=groundPose(add(v(0,ankleY,-.85),mul(up,.868)),up);
 for(const[side,s]of SIDES){legTo(pose,side,v(s*.10,ankleY,-.85),mul(Y,-1),shoe.forward,shoe.normal);supportHand(pose,side,v(s*.28,0,.52),v(s*.8,.1,-.6));}
 pose.boxes=[{id:'foot-platform',center:v(0,0,-.77),width:.52,depth:.44,height:.28}];pose.camera={yaw:65,pitch:20,viewBox:'-15 115 400 245'};return pose;
},stages('双脚台上、双掌撑地','屈肘下放胸廓','胸廓接近地面'),4200);

export const bodyweightTricepsExtensionStudy=study('bodyweight-triceps-extension','Bodyweight Triceps Extension','徒手架上臂屈伸','双手固定握住横杆，前掌踩地、躯干与腿保持延长；主要屈肘让额头接近横杆下方，再伸肘推回。',p=>{
 const a=cycle(p),shoe=forefootFrame(-1.1),rise=.7297-.2097*a,up=v(0,rise,Math.sqrt(1-rise*rise)),pose=groundPose(add(v(0,shoe.height,-.92),mul(up,.868)),up);
 for(const[side,s]of SIDES){legTo(pose,side,v(s*.14,shoe.height,-.92),mul(Y,-1),shoe.forward,shoe.normal);grip(pose,side,v(s*.25,1.02,.62),X,v(s*.3,-1,-.4));pose.handholds![side]!.grip='pronated';}
 pose.apparatus={rods:[rod('grip-bar',v(-.48,1.02,.62),v(.48,1.02,.62),.018),rod('left-upright',v(-.48,.025,.62),v(-.48,1.02,.62)),rod('right-upright',v(.48,.025,.62),v(.48,1.02,.62)),rod('left-base',v(-.48,.025,.40),v(-.48,.025,.94)),rod('right-base',v(.48,.025,.40),v(.48,.025,.94))]};pose.camera={yaw:65,pitch:14,viewBox:'-20 60 405 300'};return pose;
},stages('握杆、肘近伸直','保持身体延长并屈肘','额头接近杆下方'),4500);

export const hangingStraightLegRaiseStudy=study('hanging-straight-leg-raise','Hanging Straight-leg Raise','悬垂直腿举','双手固定握杆，双腿近伸直向前抬至髋高，骨盆轻微后卷，再受控下放回悬垂。',p=>{
 const pose=hangingKneeRaise.pose(p),angle=1.62*cycle(p),d=v(0,-Math.cos(angle),Math.sin(angle));for(const[side]of SIDES){pose.joints[`${side}Knee`]=add(pose.joints[`${side}Hip`],mul(d,BODY.thigh));foot(pose,side,add(pose.joints[`${side}Knee`],mul(d,BODY.shin)),v(0,Math.sin(angle),Math.cos(angle)),v(0,Math.cos(angle),-Math.sin(angle)));}pose.surfaceFeet=true;pose.exactSurfaceContours=true;pose.shorts={hipFlexion:true,anchoredWaist:true,continuousYoke:true};pose.camera={yaw:61,pitch:11,viewBox:'-20 -25 410 400'};return pose;
},stages('双手握杆、双腿下垂','直腿向前抬起','脚抬至髋高、骨盆后卷'),4400);

export const bearPlankHoldStudy=study('bear-plank-hold','Bear Plank Hold','熊式支撑静止','双掌与双脚前掌撑地，髋膝屈曲，双膝悬离地面；保持背部延长和稳定的四点支撑。',()=>{
 const shoe=forefootFrame(-1.05),pose=groundPose(v(0,.56,-.20),unit(v(0,.055,1)));for(const[side,s]of SIDES){legTo(pose,side,v(s*.15,shoe.height,-.59),Z,shoe.forward,shoe.normal);supportHand(pose,side,v(s*.26,0,.34),v(s*.7,.1,-.4));}pose.camera={yaw:59,pitch:22,viewBox:'15 135 330 225'};return pose;
},[{phase:0,label:'双掌前掌撑地、双膝悬空'}],4000,true);
export const supportFoundationStudies=[declinePushUpStudy,bodyweightTricepsExtensionStudy,hangingStraightLegRaiseStudy,bearPlankHoldStudy] as const;
