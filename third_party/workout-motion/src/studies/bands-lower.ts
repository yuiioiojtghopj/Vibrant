import { joinStandingBand } from './review-fixes360-common.js';
import { add, BODY, mul, sub, unit, v } from './rig.js';
import { body, cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { foot, supportHand } from './bodyweight-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { groundPose, openHand } from './mobility-common.js';
import { bandAnchor, bandHandle, bandLine, soleBandAnchor } from './bands-common.js';
import { rod } from './machine-common.js';
import { applyTorsoCurve } from './torso-curve.js';

export const bandFrontSquatStudy=study('band-front-squat','Resistance Band Front Squat','弹力带前蹲','双脚踩带，手柄维持肩前；髋膝同时弯曲下蹲，再站起拉长弹力带，双脚保持稳定。',p=>{
 const a=cycle(p),angle=.05+.32*a,pose=accessoryPose(body(v(0,.915-.40*a,-.17*a),v(0,Math.cos(angle),Math.sin(angle)),[v(-.23,.07,0),v(.23,.07,0)]));
 for(const[side,s]of SIDES){foot(pose,side,pose.joints[`${side}Ankle`]);const anchor=soleBandAnchor(pose,side);bandHandle(pose,side,add(pose.joints[`${side}Shoulder`],v(s*.16,-.04,.20)),anchor,v(s,.1,.4),X);}pose.camera={yaw:52,pitch:12,viewBox:'50 45 245 300'};pose.camera={...pose.camera!,viewBox:'89 63 164 291'};joinStandingBand(pose);return pose;
},stages('踩带站稳、手柄肩前','屈髋屈膝下蹲','下蹲低位'),4300);
export const bandDeadliftStudy=study('band-deadlift','Resistance Band Deadlift','弹力带硬拉','双脚踩带、双手握带柄；髋向后折叠、膝微屈，手臂自然延长，再伸髋站起。',p=>{
 const a=cycle(p),angle=.06+1.02*a,pose=accessoryPose(body(v(0,.925-.17*a,-.28*a),v(0,Math.cos(angle),Math.sin(angle)),[v(-.20,.07,0),v(.20,.07,0)]));
 for(const[side,s]of SIDES){foot(pose,side,pose.joints[`${side}Ankle`]);const shoulder=pose.joints[`${side}Shoulder`],anchor=soleBandAnchor(pose,side);bandHandle(pose,side,add(shoulder,v(s*.14,-.61,.05)),anchor,v(s,-1,.2),X);}pose.camera={yaw:67,pitch:12,viewBox:'35 35 265 310'};pose.camera={...pose.camera!,viewBox:'95 62 157 294'};joinStandingBand(pose);return pose;
},stages('直立持带','髋后移、躯干前倾','髋铰链低位'),4300);
/** A finite ankle cuff around the lower shank, with a side-facing elastic exit. */
function ankleCuff(pose:ReturnType<typeof groundPose>,side:'left'|'right',anchor:ReturnType<typeof v>){
 const j=pose.joints,up=unit(sub(j[`${side}Knee`],j[`${side}Ankle`])),center=add(j[`${side}Ankle`],mul(up,.06)),s=side==='left'?-1:1,front=unit(v(0,-up.z,up.y)),points=Array.from({length:17},(_,i)=>add(center,add(mul(X,.047*Math.cos(i*Math.PI/8)),mul(front,.047*Math.sin(i*Math.PI/8)))));
 pose.apparatus={...pose.apparatus,cables:[...pose.apparatus?.cables??[],...points.slice(0,-1).map((a,i)=>({id:side+'-cuff-'+i,a,b:points[i+1]}))]};bandLine(pose,side+'-cuff-tab',add(center,v(s*.047,0,0)),add(center,v(s*.058,0,0)),.014,Y);bandLine(pose,side+'-resistance',add(center,v(s*.058,0,0)),anchor,.014,Y);
}
export const bandProneLegCurlStudy=study('band-prone-leg-curl','Resistance Band Prone Leg Curl','弹力带俯卧腿弯举','俯卧支撑，弹力带连接右脚踝与身后低锚；保持大腿稳定，屈右膝把脚跟带向臀部，再伸膝还原。',p=>{
 const a=cycle(p),pose=groundPose(v(0,.1161,0),Z);applyTorsoCurve(pose,{pelvisUp:Z,flexion:-.20});
 for(const[side,s]of SIDES){const hip=pose.joints[`${side}Hip`],knee=add(hip,v(0,0,-BODY.thigh)),angle=side==='right'?.10+1.85*a:.10,shin=v(0,Math.sin(angle),-Math.cos(angle));pose.joints[`${side}Knee`]=knee;foot(pose,side,add(knee,mul(shin,BODY.shin)),v(0,Math.sin(angle-.64),-Math.cos(angle-.64)),v(0,Math.cos(angle-.64),Math.sin(angle-.64)));supportHand(pose,side,v(s*.28,0,.35),v(s,-.2,-.3));}
 const anchor=v(.48,.10,-1.25);bandAnchor(pose,'low',anchor);ankleCuff(pose,'right',anchor);pose.camera={yaw:65,pitch:20,viewBox:'-10 175 365 180'};pose.camera={...pose.camera!,viewBox:'53 194 344 173'};return pose;
},stages('俯卧、右腿近伸直','右膝屈曲抬跟','脚跟靠近臀部'),4100);
export const bandStandingHipExtensionStudy=study('band-standing-hip-extension','Resistance Band Standing Hip Extension','弹力带站姿后伸髋','双手扶稳前方支架，左脚支撑；右腿近伸直向后摆，保持躯干不后仰，控制回收。',p=>{
 const a=cycle(p),pose=accessoryPose(body(v(-.07,.935,0),Y,[v(-.18,.07,0),v(.18,.10,0)])),j=pose.joints,angle=.20+.42*a,d=unit(v(.10,-Math.cos(angle),-Math.sin(angle)));j.rightKnee=add(j.rightHip,mul(d,BODY.thigh));foot(pose,'right',add(j.rightKnee,mul(d,BODY.shin)),v(0,Math.sin(angle),Math.cos(angle)),v(0,Math.cos(angle),-Math.sin(angle)));foot(pose,'left',j.leftAnkle);
 for(const[side,s]of SIDES)supportHand(pose,side,v(s*.28,1.198,.42),v(s,-.4,.2),Z,Y);
 pose.apparatus={rods:[rod('support',v(-.4,1.18,.42),v(.4,1.18,.42),.018),rod('support-l',v(-.4,.02,.42),v(-.4,1.18,.42)),rod('support-r',v(.4,.02,.42),v(.4,1.18,.42))]};const anchor=v(.62,.13,.65);bandAnchor(pose,'low',anchor);ankleCuff(pose,'right',anchor);pose.camera={yaw:62,pitch:12,viewBox:'0 35 355 320'};pose.camera={...pose.camera!,viewBox:'81 58 195 304'};return pose;
},stages('左脚站稳、右脚离地','保持直膝后伸髋','右腿向后伸展'),3900);
export const bandTerminalKneeExtensionStudy=study('band-terminal-knee-extension','Resistance Band Terminal Knee Extension','弹力带终末伸膝','弹力带绕右膝后侧，双脚踩地；右膝从微屈伸直到接近直线，再控制微屈，躯干保持直立。',p=>{
 const a=cycle(p),hipY=.865+.055*a,pose=accessoryPose(body(v(0,hipY,-.055+.055*a),Y,[v(-.20,.07,-.13),v(.16,.07,0)]));
 for(const[side,s]of SIDES){foot(pose,side,pose.joints[`${side}Ankle`]);raiseArm(pose,side,v(s*.50,-1,.08));openHand(pose,side,sub(pose.joints[`${side}Wrist`],pose.joints[`${side}Elbow`]),v(s,0,0));}
 const knee=pose.joints.rightKnee,r=.067,anchor=v(.16,.53,.85),points=Array.from({length:13},(_,i)=>add(knee,v(r*Math.cos(i*Math.PI/12),0,-r*Math.sin(i*Math.PI/12))));pose.apparatus={cables:points.slice(0,-1).map((a,i)=>({id:'knee-wrap-'+i,a,b:points[i+1]}))};
 for(const[s,i]of [[-1,12],[1,0]] as const){const end=add(anchor,v(s*.20,0,0));bandAnchor(pose,'knee-'+s,end);bandLine(pose,'knee-band-'+s,points[i],end,.014,Y);}pose.camera={yaw:70,pitch:10,viewBox:'0 25 355 330'};pose.camera={...pose.camera!,viewBox:'32 61 197 292'};return pose;
},stages('双足固定、右膝微屈','对抗弹力逐渐伸膝','右膝接近伸直'),3500);
export const lowerBandStudies=[bandFrontSquatStudy,bandDeadliftStudy,bandProneLegCurlStudy,bandStandingHipExtensionStudy,bandTerminalKneeExtensionStudy] as const;
