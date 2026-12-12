import { add, bendJoint, BODY, mul, v } from './rig.js';
import { arm, body, cycle, SIDES, stages, study, Y, Z } from './expansion-common.js';
import { foot, supportHand } from './bodyweight-common.js';
import { accessoryPose } from './accessory-upper.js';
import { applyTorsoCurve } from './torso-curve.js';
import { clothFloor, groundPose, halfKneel } from './mobility-common.js';

export const seated9090HipSwitchStudy=study('seated-90-90-hip-switch','Seated 90/90 Hip Switch','90/90坐姿髋转换','坐姿双手在身后支撑，两膝一起向左右落下；双脚围绕脚跟转动，骨盆保持在地面。',p=>{
 const a=cycle(p,.5),angle=-Math.PI/2+Math.PI*a,pose=groundPose(v(0,.16,0),v(0,.97,-Math.sqrt(1-.97**2)));
 const position=(h:number)=>{
  for(const[side,s]of SIDES){pose.joints[`${side}Hip`]=v(s*.10,h,0);const forward=v(Math.sin(angle*.35),0,Math.cos(angle*.35)),ankle=add(v(s*.48,0,.43),add(mul(forward,.065),mul(Y,.07)));foot(pose,side,ankle,forward,Y);pose.joints[`${side}Knee`]=bendJoint(pose.joints[`${side}Hip`],ankle,BODY.thigh,BODY.shin,v(Math.sin(angle),Math.cos(angle)+.05-.05*s*Math.sin(angle),0));}
  applyTorsoCurve(pose,{pelvisUp:v(0,.97,-Math.sqrt(1-.97**2)),flexion:0});
 };
 let lo=-.02,hi=.25;for(let i=0;i<36;i++){const h=(lo+hi)/2;position(h);if(clothFloor(pose)<.0002)lo=h;else hi=h;}position((lo+hi)/2);
 for(const[side,s]of SIDES)supportHand(pose,side,v(s*.34,0,-.24),v(s,-.3,-.4),mul(Z,-1));
 pose.camera={yaw:17,pitch:29,viewBox:'-40 120 445 240'};return pose;
},[{phase:0,label:'双膝落向左侧'},{phase:.25,label:'抬膝经过中间'},{phase:.5,label:'双膝落向右侧'},{phase:.75,label:'抬膝转回'}],6000);

export const adductorRockBackStudy=study('adductor-rock-back','Adductor Rock-back','内收肌后坐','左膝和双掌支撑，右腿向侧方伸出；髋向后移，再回到起始支撑位置。',p=>{
 const a=cycle(p),knee=v(-.10,.0430,-.30),dz=-.20*a,right=v(.85,.07,-.38);
 let lo=-.10,hi=.10;for(let i=0;i<25;i++){const x=(lo+hi)/2,y=knee.y+Math.sqrt(BODY.thigh**2-dz**2-x*x),distance=Math.hypot(right.x-x-.10,right.y-y,right.z-knee.z-dz);if(distance>.867)lo=x;else hi=x;}
 const x=(lo+hi)/2,hips=v(x,knee.y+Math.sqrt(BODY.thigh**2-dz**2-x*x),knee.z+dz),up=v(0,.17,Math.sqrt(1-.17**2)),ankle=add(knee,v(0,.10,-Math.sqrt(BODY.shin**2-.10**2))),pose=accessoryPose(body(hips,up,[ankle,right],v(.15,.1,1)));
 pose.joints.leftKnee=knee;foot(pose,'left',ankle,v(0,-.3,-Math.sqrt(.91)),v(0,Math.sqrt(.91),-.3));foot(pose,'right',right,Z,Y);
 for(const[side,s]of SIDES)supportHand(pose,side,v(s*.27,0,.23),v(s,.05,-.5));
 pose.camera={yaw:25,pitch:25,viewBox:'-45 110 460 250'};return pose;
},stages('一膝支撑、另一腿伸向侧方','髋向后移动','保持双掌和工作脚支撑'),4900);

export const halfKneelingHipFlexorRockStudy=study('half-kneeling-hip-flexor-rock','Half-kneeling Hip-flexor Rock','半跪姿髋屈肌动态伸展','后膝跪地、前脚踩稳，躯干直立，骨盆沿后侧大腿的弧线向前移后返回。',p=>{
 const pose=halfKneel(.08+.25*cycle(p),.18);return pose;
},stages('前脚与后膝稳定支撑','保持直立向前移髋','后侧髋前方展开'),5100);

export const halfKneelingAnkleRockStudy=study('half-kneeling-ankle-rock','Half-kneeling Ankle Dorsiflexion Rock','半跪姿踝背屈前移','前脚整只鞋底固定，前膝沿脚尖方向向前越过踝部，再缓慢退回，脚跟不抬起。',p=>{
 const a=cycle(p),pose=halfKneel(.30+.40*a,.10),j=pose.joints;
 for(const[side,s]of SIDES){const wrist=add(j.rightKnee,v(s*.12,.14,-.03));arm(j,side,wrist,v(s,-.2,.2));}
 pose.camera={yaw:75,pitch:11,viewBox:'-30 80 430 280'};return pose;
},stages('前脚踩平','前膝沿脚尖向前','保持脚跟落地'),4700);
export const hipMobilityStudies=[seated9090HipSwitchStudy,adductorRockBackStudy,halfKneelingHipFlexorRockStudy,halfKneelingAnkleRockStudy] as const;
