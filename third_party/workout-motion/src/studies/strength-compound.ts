import { add, bendJoint, BODY, cross, sub, unit, v } from './rig.js';
import { body, dumbbell, SIDES, study, X, Z } from './expansion-common.js';
import { accessoryPose } from './accessory-upper.js';
import { overheadStudy } from './overhead.js';
import { cleanChannel } from './clean.js';
import { norm } from './plyometric-common.js';
import { grip } from './machine-common.js';

const pushDip=cleanChannel([[0,0],[.16,1],[.32,0],[1,0]]),pushReach=cleanChannel([[0,0],[.19,0],[.31,.45],[.45,1],[.58,1],[.85,0],[1,0]]);
export const barbellPushPressStudy=study('barbell-push-press','Barbell Push Press','杠铃借力推举','前架持杠，小幅屈膝后蹬腿，将力量接到伸肘推举；头顶伸展后控制回架，不二次下蹲接杠。',p=>{
 const t=norm(p),dip=pushDip(t),reach=pushReach(t),source=overheadStudy.pose(Math.acos(1-2*reach)/(2*Math.PI)),offset=v(0,-.115*dip,-.02*dip),pose={...accessoryPose(source.joints),bar:{...source.bar!,center:add(add(source.bar!.center,offset),v(0,.029*reach,0))}};
 for(const name of ['head','neck','leftHip','rightHip','leftShoulder','rightShoulder','leftElbow','rightElbow','leftWrist','rightWrist'] as const)pose.joints[name]=add(pose.joints[name],offset);
 for(const[side,s]of SIDES){pose.joints[`${side}Knee`]=bendJoint(pose.joints[`${side}Hip`],pose.joints[`${side}Ankle`],BODY.thigh,BODY.shin,v(s*.22,0,1));grip(pose,side,add(pose.bar.center,v(s*.405,0,0)),X,v(s*.5,-1,.3));}pose.camera={yaw:42,pitch:9,viewBox:'-50 -30 455 400'};return pose;
},[{phase:0,label:'稳定前架'},{phase:.16,label:'一次屈膝预载'},{phase:.31,label:'蹬腿接上推'},{phase:.48,label:'头顶伸展'}],2900);
const thrusterSquat=cleanChannel([[0,0],[.25,1],[.50,0],[1,0]]),thrusterPress=cleanChannel([[0,0],[.36,0],[.52,.6],[.62,1],[.71,1],[.88,0],[1,0]]);
export const dumbbellThrusterStudy=study('dumbbell-thruster','Dumbbell Thruster','哑铃深蹲推举','双铃在肩前，完整下蹲后连续伸髋伸膝，接着将双铃推至头顶，再降回肩前。',p=>{
 const t=norm(p),squat=thrusterSquat(t),press=thrusterPress(t),lean=.04+.34*squat,pose=accessoryPose(body(v(0,.918-.40*squat,-.18*squat),v(0,Math.cos(lean),Math.sin(lean)),[v(-.24,.07,0),v(.24,.07,0)])),weights=[];
 for(const[side,s]of SIDES){const shoulder=pose.joints[`${side}Shoulder`],center=add(shoulder,v(s*(.14-.065*press),-.07+.69*press,.20-.18*press));grip(pose,side,center,Z,v(s*.5,-1,.3));const reach=unit(sub(pose.joints[`${side}Wrist`],pose.joints[`${side}Elbow`])),axis=unit(cross(X,reach));pose.handholds![side]!.axis=axis;weights.push(dumbbell(side,center,axis,.075));}pose.dumbbells=weights;pose.camera={yaw:40,pitch:10,viewBox:'-45 -35 445 405'};return pose;
},[{phase:0,label:'肩前持铃'},{phase:.25,label:'深蹲低位'},{phase:.48,label:'伸腿接推举'},{phase:.65,label:'双铃过顶伸展'},{phase:.88,label:'控制回到肩前'}],4000);
export const compoundStrengthStudies=[barbellPushPressStudy,dumbbellThrusterStudy] as const;
