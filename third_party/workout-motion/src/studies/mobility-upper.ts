import { add, mul, unit, v } from './rig.js';
import { arm, cycle, SIDES, stages, study } from './expansion-common.js';
import { quadrupedPose, supportHand } from './bodyweight-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { applyTorsoCurve, torsoFrameAt } from './torso-curve.js';
import { norm } from './plyometric-common.js';

export const armCirclesStudy=study('arm-circles','Arm Circles','手臂绕环','双臂向侧方伸展，在肩外侧连续画小圆；躯干和双脚保持稳定。',p=>{
 const t=norm(p)*Math.PI*2,pose=accessoryPose();
 for(const[side,s]of SIDES){const direction=unit(v(s*.94,.24*Math.sin(t),.24*Math.cos(t)));raiseArm(pose,side,direction);}
 pose.camera={yaw:25,pitch:10,viewBox:'-45 -20 450 390'};return pose;
},[{phase:0,label:'双臂侧展、向前绕'},{phase:.25,label:'绕至上方'},{phase:.5,label:'绕至后方'},{phase:.75,label:'绕至下方'}],2800);

export const catCowStudy=study('cat-cow','Cat–Cow','猫牛式','双掌和双膝固定支撑，脊柱从轻微伸展连续转为拱背，头颈跟随胸椎。',p=>{
 const pose=quadrupedPose(),a=cycle(p),flex=-.48+1.06*a,base=.17+flex/2;
 applyTorsoCurve(pose,{pelvisUp:v(0,Math.sin(base),Math.cos(base)),flexion:flex});
 for(const[side,s]of SIDES)supportHand(pose,side,v(s*.25,0,.25),v(s*.6,.1,-.5));
 pose.exactSurfaceContours=true;pose.surfaceFeet=true;pose.shorts={hipFlexion:true,anchoredWaist:true,continuousYoke:true};pose.localOcclusion={hips:true,elbows:true};pose.camera={yaw:73,pitch:12,viewBox:'-20 125 405 235'};return pose;
},stages('轻微伸展、抬头','脊柱逐段回中立','拱背、下巴回收'),5800);

export const quadrupedThoracicRotationStudy=study('quadruped-thoracic-rotation','Quadruped Thoracic Rotation','四点跪姿胸椎旋转','左掌和双膝保持原位，右手在头侧，胸廓带动右肘向外上方打开，再回到朝地面。',p=>{
 const pose=quadrupedPose(),a=cycle(p);
 applyTorsoCurve(pose,{pelvisUp:v(0,.17,Math.sqrt(1-.17**2)),flexion:0,twist:1.02*a});
 supportHand(pose,'left',v(-.25,0,.25),v(-1,.1,-.3));
 const f=torsoFrameAt(pose,1),wrist=add(add(pose.joints.head,mul(f.side,.145)),mul(f.up,-.011));
 arm(pose.joints,'right',wrist,add(mul(f.side,.45+.55*a),mul(f.front,1.5*(1-a))));
 pose.handContacts={...pose.handContacts,right:{center:add(wrist,mul(f.up,.045)),forward:f.up,normal:f.side}};
 pose.exactSurfaceContours=true;pose.surfaceFeet=true;pose.shorts={hipFlexion:true,anchoredWaist:true,continuousYoke:true};pose.localOcclusion={hips:true,elbows:true};pose.camera={yaw:-42,pitch:23,viewBox:'-25 90 420 275'};return pose;
},stages('右手头侧、肘朝地面','胸廓向右转动','右肘打开、骨盆稳定'),4800);
export const upperMobilityStudies=[armCirclesStudy,catCowStudy,quadrupedThoracicRotationStudy] as const;
