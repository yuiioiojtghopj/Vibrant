import { add, BODY, mul, v } from './rig.js';
import { arm, cycle, stages, study, X, Y, Z } from './expansion-common.js';
import { foot, legTo } from './bodyweight-common.js';
import { clamshellStudy } from './accessory-lower.js';
import { norm } from './plyometric-common.js';
function sideBase(inner=false){
 const pose=clamshellStudy.pose(0),j=pose.joints,hipY=inner?.2006:.2026;
 for(const point of Object.values(j))point.y+=hipY-.210;
 const ankleY=.053;legTo(pose,'left',v(-.02,ankleY,j.leftHip.z-Math.sqrt(.868**2-(j.leftHip.y-ankleY)**2-.02**2)),Y,v(-1,0,0),Z);
 // The lower palm supports the skull; the upper palm rests on the hip side.
 const headFloor=inner?.2667759200251648:.2687759200251648;
 const lower=v(0,headFloor-.014,.74),upper=v(.02,inner?.3947:.3935,.08);
 arm(j,'left',add(add(lower,mul(X,-.05)),mul(Y,-.024)),v(1,-.98,0));
 arm(j,'right',add(add(upper,mul(X,-.05)),mul(Y,.024)),v(.4,.5,-.5));
 pose.handContacts={left:{center:lower,forward:X,normal:mul(Y,-1)},right:{center:upper,forward:X,normal:Y}};
 pose.apparatus=undefined;pose.camera={yaw:52,pitch:24,viewBox:'-40 100 450 300'};return pose;
}
export const pilatesSideKickStudy=study('pilates-side-kick-front-back','Pilates Side Kick Front and Back','普拉提侧卧前后踢腿','侧卧稳定躯干，上侧腿近伸直；从髋部向前踢、再向后延长，骨盆保持稳定。',p=>{
 const pose=sideBase(),angle=.12+.65*Math.sin(norm(p)*Math.PI*2),d=v(Math.sin(angle),0,-Math.cos(angle));pose.joints.rightKnee=add(pose.joints.rightHip,mul(d,BODY.thigh));foot(pose,'right',add(pose.joints.rightKnee,mul(d,BODY.shin)),d,v(Math.cos(angle),0,Math.sin(angle)));return pose;
},[{phase:0,label:'侧卧、上腿延长'},{phase:.25,label:'上腿向前踢'},{phase:.5,label:'经过身体延长线'},{phase:.75,label:'上腿向后延长'}],4000);
export const sideLyingLegRaiseStudy=study('side-lying-leg-raise','Side-lying Leg Raise','侧卧抬腿','侧卧保持骨盆叠放，上侧腿伸直向上抬，脚尖与膝盖朝向一致，再控制下降。',p=>{
 const pose=sideBase(),angle=.06+.70*cycle(p),d=v(0,Math.sin(angle),-Math.cos(angle));pose.joints.rightKnee=add(pose.joints.rightHip,mul(d,BODY.thigh));foot(pose,'right',add(pose.joints.rightKnee,mul(d,BODY.shin)),d,X);return pose;
},stages('侧卧、上腿延长','上腿向上外展','上腿抬至高位'),3700);
export const sideLyingInnerThighLiftStudy=study('side-lying-inner-thigh-lift','Side-lying Inner Thigh Lift','侧卧内收抬腿','侧卧，上侧腿屈膝并把脚放在身体前方支撑；下侧腿近伸直向上抬，再缓慢下降。',p=>{
 const pose=sideBase(true),j=pose.joints,angle=.04+.25*cycle(p),d=v(0,Math.sin(angle),-Math.cos(angle));j.leftKnee=add(j.leftHip,mul(d,BODY.thigh));foot(pose,'left',add(j.leftKnee,mul(d,BODY.shin)),d,X);legTo(pose,'right',v(.43,.07,-.38),v(1,.2,0));return pose;
},stages('上脚在身前踩稳、下腿延长','下侧腿轻抬','内侧大腿抬起'),3700);
export const sidePilatesStudies=[pilatesSideKickStudy,sideLyingLegRaiseStudy,sideLyingInnerThighLiftStudy] as const;
