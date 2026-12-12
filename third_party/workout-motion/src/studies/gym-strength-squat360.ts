import { add, bendJoint, blend, BODY, dot, mul, sub, unit, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { body, cycle, SIDES, stages, study, X, Y } from './expansion-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { foot } from './bodyweight-common.js';
import { grip, rod } from './machine-common.js';
import { fixedGrip360, seatContact360 } from './gym360-common.js';
import { cleanChannel } from './clean.js';
import { norm } from './plyometric-common.js';
import { openHand } from './mobility-common.js';

// Intersect the two fixed leg lengths with the vertical plane of each shoe.
function squatLegs(hips: Vec3, up: Vec3) {
 const pose=accessoryPose(body(hips,up,[v(-.24,.07,0),v(.24,.07,0)]));
 for(const [side,sign] of SIDES){
  const forward=unit(v(sign*.20,0,1)), lateral=v(forward.z,0,-forward.x);
  const hip=pose.joints[`${side}Hip`], ankle=pose.joints[`${side}Ankle`];
  const offset=dot(sub(hip,ankle),lateral), projectedHip=sub(hip,mul(lateral,offset));
  pose.joints[`${side}Knee`]=bendJoint(projectedHip,ankle,Math.sqrt(BODY.thigh**2-offset**2),BODY.shin,forward);
  foot(pose,side,ankle,forward,Y);
 }
 return pose;
}

export const zercherSquatStudy=study('zercher-squat','Zercher Squat','泽奇深蹲','将杠铃托在两侧肘窝，前臂向上折起；双脚踩稳，保持胸廓稳定，屈髋屈膝下蹲后站起，杠铃随躯干移动。',phase=>{
 const a=cycle(phase),lean=.08+.30*a,up=v(0,Math.cos(lean),Math.sin(lean)),front=v(0,-Math.sin(lean),Math.cos(lean)),p=squatLegs(v(0,.912-.377*a,-.20*a),up);
 for(const[side,sign]of SIDES){raiseArm(p,side,add(add(mul(X,sign*.25),mul(up,-.57)),mul(front,.80)),add(add(mul(X,-sign*.12),mul(up,.98)),mul(front,.12)));openHand(p,side,unit(sub(p.joints[`${side}Wrist`],p.joints[`${side}Elbow`])),front);}
 const elbows=blend(p.joints.leftElbow,p.joints.rightElbow,.5),center=add(add(elbows,mul(up,.1337239405)),mul(front,-.0520252571));
 p.apparatus={rods:[rod('zercher-shaft',add(center,v(-.88,0,0)),add(center,v(.88,0,0)),.014)]};p.dumbbells=SIDES.map(([side,sign])=>({id:side+'-load',center:add(center,v(sign*.69,0,0)),axis:X,halfLength:.033,plateRadius:.16}));p.camera={yaw:43,pitch:12,viewBox:'-55 0 470 360'};return p;
},stages('肘窝托杠、站稳','屈髋屈膝下蹲','下蹲到舒适深度'),4500);
const boxDepth=cleanChannel([[0,0],[.36,1],[.48,1],[.86,0],[1,0]]);
function boxSquatBody(a:number){
 const lean=.08+.36*a,up=v(0,Math.cos(lean),Math.sin(lean)),front=v(0,-Math.sin(lean),Math.cos(lean)),p=squatLegs(v(0,.912-.387*a,-.24*a),up);
 const shoulders=blend(p.joints.leftShoulder,p.joints.rightShoulder,.5),center=sub(sub(shoulders,mul(up,.010)),mul(front,.1064));
 for(const[side,sign]of SIDES){grip(p,side,add(center,v(sign*.37,0,0)),X,add(v(sign,0,0),mul(up,-.75)));fixedGrip360(p,side,X);}
 p.bar={center,halfLength:.90,plateRadius:.16,support:'upper-back',depthPolicy:'physical'};p.grips={left:p.handholds!.left!.center,right:p.handholds!.right!.center};return p;
}
let boxHeight360:number|undefined;
export const barbellBoxSquatStudy=study('barbell-box-squat','Barbell Box Squat','杠铃箱式深蹲','杠铃放稳上背，双脚固定；屈髋屈膝向后下方坐到箱面，短暂停住而不后仰，再保持躯干稳定站起。',phase=>{
 const a=boxDepth(norm(phase)),p=boxSquatBody(a);boxHeight360??=seatContact360(boxSquatBody(1),-.56,-.08,.29)-.0002;
 p.boxes=[{id:'squat-box',center:v(0,0,-.32),width:.58,depth:.48,height:boxHeight360}];p.camera={yaw:60,pitch:14,viewBox:'-65 5 490 355'};return p;
},[{phase:0,label:'上背持杠、双脚站稳'},{phase:.18,label:'屈髋屈膝坐向箱面'},{phase:.42,label:'箱面短暂停顿、躯干稳定'},{phase:.70,label:'伸髋伸膝站起'}],5000);
export const squatStrength360Studies=[zercherSquatStudy,barbellBoxSquatStudy] as const;
