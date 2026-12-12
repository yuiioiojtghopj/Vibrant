import { add, bendJoint, blend, BODY, cross, mul, sub, unit, v } from './rig.js';
import { body, cycle, SIDES, stages, study, X } from './expansion-common.js';
import { accessoryPose } from './accessory-upper.js';
import { foot, supportHand } from './bodyweight-common.js';
import { grip, rod, roller } from './machine-common.js';
import { fixedGrip360 } from './gym360-common.js';
import { cleanChannel } from './clean.js';
import { norm, plantedAnkle, turn } from './plyometric-common.js';
import { garmentGeometry, garmentRingPoint } from './shorts.js';

export const meadowsRowStudy=study('meadows-row','Meadows Row','梅多斯地雷杆划船','在地雷杆自由端旁错步站稳、髋向后折叠，左手扶大腿；右手握粗杠套向右下肋方向上拉，再控制放下，躯干保持稳定。',phase=>{
 const a=cycle(phase),up=v(0,Math.cos(1.05),Math.sin(1.05)),p=accessoryPose(body(v(0,.80,-.24),up,[v(-.21,.07,.08),v(.21,.07,-.18)])),pivot=v(.35+1.71*Math.cos(.51),.08,.02),angle=.22+.29*a,swivel=.24*(1-a),axis=v(-Math.cos(angle)*Math.cos(swivel),Math.sin(angle),Math.cos(angle)*Math.sin(swivel)),tip=add(pivot,mul(axis,1.82)),hold=add(pivot,mul(axis,1.71));
 foot(p,'left',p.joints.leftAnkle);foot(p,'right',p.joints.rightAnkle);grip(p,'right',hold,axis,v(1,0,-1));fixedGrip360(p,'right',axis);
 const leg=garmentGeometry(p).legs[0],i=Math.max(1,leg.rings.length-2),phi=2.3,ring=leg.rings[i],contact=garmentRingPoint(ring,phi),forward=unit(sub(garmentRingPoint(leg.rings[Math.min(i+1,leg.rings.length-1)],phi),garmentRingPoint(leg.rings[i-1],phi))),around=add(mul(ring.side,-Math.sin(phi)*ring.rx),mul(ring.front,Math.cos(phi)*ring.rz)),normal=unit(cross(around,forward));supportHand(p,'left',contact,v(-1,.2,-.3),forward,normal);
 p.apparatus={rods:[rod('landmine-base',v(pivot.x-.16,.025,pivot.z),v(pivot.x+.16,.025,pivot.z),.025),rod('landmine-post',v(pivot.x,.025,pivot.z),pivot,.024),rod('landmine-bar',pivot,tip,.014),rod('thick-sleeve',add(pivot,mul(axis,1.56)),tip,.024)],rollers:[roller('landmine-pivot',pivot,.10,.04,v(0,0,1))]};p.dumbbells=[{id:'landmine-load',center:add(pivot,mul(axis,1.50)),axis,halfLength:.04,plateRadius:.16}];p.camera={yaw:40,pitch:15,viewBox:'-45 45 490 315'};return p;
},stages('髋铰链、单手握杠套','肘向上后方拉','粗杠套靠近下肋'),4200);
// Travel is slow off the floor and accelerates once the shaft reaches the thigh.
const pullTravel = cleanChannel([[0,0],[.16,.28],[.22,.425],[.275,.55],[.31,.77],[.36,1],[.44,1],[.64,.47],[.86,0],[1,0]]);
const pullLean = cleanChannel([[0,1.06],[.41,1.035],[.48,1.01],[.56,.80],[.69,.54],[.84,.24],[1,0]]);
const shoulderDepth = cleanChannel([[0,.134],[.065,.085],[.18,.065],[.31,.112],[.43,.175],[.54,.115],[.68,.145],[.82,.12],[1,0]]);
const barDepth = cleanChannel([[0,.129],[.065,.136],[.16,.131],[.32,.122],[.48,.117],[.60,.138],[.73,.17],[.85,.182],[1,.16]]);
const pullFinish = cleanChannel([[0,0],[.68,0],[.84,.27],[1,1]]);
export const cleanPullStudy=study('clean-pull','Clean Pull','杠铃翻举拉','杠轴从前掌上方起动。蹬地伸膝，保持背角让杠过膝；杠到大腿下中段再加速伸髋，末段伸踝耸肩，沿原路还地。',phase=>{
 const travel=pullTravel(norm(phase)), lean=pullLean(travel), finish=pullFinish(travel);
 const pitch=-.55*finish, toeOut=.24, feet=[plantedAnkle(v(-.17,.07,0),pitch,-toeOut),plantedAnkle(v(.17,.07,0),pitch,toeOut)] as const;
 const up=v(0,Math.cos(lean),Math.sin(lean)), z=barDepth(travel), shoulderZ=shoulderDepth(travel);
 const armDrop=Math.sqrt(.638**2-.22**2-(z-shoulderZ)**2);
 const flatTop=.925+.49-Math.sqrt(.638**2-.22**2-.16**2);
 const center=v(0,.225+(flatTop-.225)*travel+feet[0].y-.07+.025*finish,z);
 const hip=v(0,center.y+armDrop-.49*up.y-.025*finish,shoulderZ-.49*up.z);
 const p=accessoryPose(body(hip,up,feet));
 p.torsoShoulders=blend(p.joints.leftShoulder,p.joints.rightShoulder,.5);
 for(const[side,sign]of SIDES){
  // The knees clear the rising shaft as they track toward the turned-out toes.
  const flare=.34*(1-travel)**2;
  p.joints[`${side}Knee`]=bendJoint(p.joints[`${side}Hip`],p.joints[`${side}Ankle`],BODY.thigh,BODY.shin,v(sign*flare,0,1));
  p.joints[`${side}Shoulder`]=add(p.joints[`${side}Shoulder`],v(0,.025*finish,0));
  foot(p,side,p.joints[`${side}Ankle`],turn(v(0,Math.sin(pitch),Math.cos(pitch)),sign*toeOut),turn(v(0,Math.cos(pitch),-Math.sin(pitch)),sign*toeOut));
  grip(p,side,add(center,v(sign*.42,0,0)),X,v(sign,.1,-.4));fixedGrip360(p,side,X);
 }
 p.bar={center,halfLength:.90,plateRadius:.225,support:'hands',grip:'pronated',depthPolicy:'physical'};
 p.grips={left:p.handholds!.left!.center,right:p.handholds!.right!.center};
 p.camera={yaw:43,pitch:11,viewBox:'-55 -5 470 370'};return p;
},[{phase:0,label:'杠轴在前掌上方、杠片着地'},{phase:.226,label:'保持背角、蹬地让杠过膝'},{phase:.36,label:'伸髋伸踝并耸肩、双臂近直'},{phase:.70,label:'控制屈髋还地'}],3400);
export const pullStrength360Studies=[meadowsRowStudy,cleanPullStudy] as const;
