import { add, bendJoint, blend, BODY, cross, dot, mul, sub, unit, v } from './rig.js';
import { cycle, dumbbell, SIDES, stages, study, X } from './expansion-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { rotateAbout } from './torso-curve.js';
import { seatContact360, seated360 } from './gym360-common.js';
import { dumbbellBenchPressStudy } from './expansion-push.js';
import { overheadStudy } from './overhead.js';
import { cleanChannel } from './clean.js';
import { norm, plantedAnkle } from './plyometric-common.js';
import { foot } from './bodyweight-common.js';
import { grip } from './machine-common.js';
import { openHand } from './mobility-common.js';

export const arnoldPressStudy=study('arnold-press','Arnold Press','阿诺德推举','坐稳贴背，从胸前掌心朝向自己的屈肘姿势开始；向外打开肘部并旋转前臂，连贯推到头顶，再按原路转回。',phase=>{
 const a=cycle(phase),p=seated360(-.08),theta=.60+2.44*a,azimuth=.54+.85*a,weights=[];
 for(const[side,sign]of SIDES){raiseArm(p,side,v(sign*Math.sin(theta)*Math.sin(azimuth),-Math.cos(theta),Math.sin(theta)*Math.cos(azimuth)),v(sign*(.02+.08*(1-a)),1,.20*(1-a)));
  const reach=unit(sub(p.joints[`${side}Wrist`],p.joints[`${side}Elbow`])),base=unit(sub(X,mul(reach,dot(X,reach)))),
    // Each hand turns inward through neutral. Both shafts share the same axis at lockout.
    axis=rotateAbout(base,reach,(a===1 ? 1 : sign)*Math.PI*a),center=add(p.joints[`${side}Wrist`],mul(reach,.05)),normal=mul(unit(cross(axis,reach)),-1);
  (p.handholds??={})[side]={center,axis,grip:'pronated',palmNormal:normal,thumb:mul(unit(cross(normal,reach)),sign)};weights.push(dumbbell(side,center,axis));
 }
 p.dumbbells=weights;p.camera={yaw:30,pitch:12,viewBox:'-55 -15 470 390'};return p;
},stages('胸前屈肘、掌心朝内','打开双肘、旋转上推','头顶伸臂、掌心朝前'),4300);
export const singleArmDumbbellBenchPressStudy=study('single-arm-dumbbell-bench-press','Single-arm Dumbbell Bench Press','单臂哑铃卧推','肩背和骨盆稳定贴凳，双脚踩地；右手从胸侧推举一只哑铃，左臂向体侧打开保持平衡，躯干不随负重扭转。',phase=>{
 const p=dumbbellBenchPressStudy.pose(phase);Object.assign(p,{...accessoryPose(p.joints),apparatus:p.apparatus});
 // Fit this new bench to the actual complete torso and cloth surfaces.
 const backY=.4648,seatY=seatContact360(p,.25,.57,.175)-.0002;
 p.apparatus={...p.apparatus,pads:p.apparatus!.pads!.map(q=>q.id==='back-pad'?{...q,center:v(0,backY,-.21),length:.92}:q.id==='seat-pad'?{...q,center:{...q.center,y:seatY}}:q),rods:p.apparatus!.rods!.map(r=>r.id==='bench-support'?{...r,b:{...r.b,y:backY-.065}}:r.id==='bench-seat-support'?{...r,b:{...r.b,y:seatY-.065}}:r)};
 const shoulders=blend(p.joints.leftShoulder,p.joints.rightShoulder,.5);let low=0,high=.4;
 for(let i=0;i<32;i++){const angle=(low+high)/2,uy=-Math.sin(angle),minimum=Math.min(...[[-.113,.043],[-.076,.069],[-.012,.090],[.084,.087],[.127,.074]].map(([h,r])=>shoulders.y+(.235+h)*uy-r*Math.cos(angle)));if(minimum>backY+.0002)low=angle;else high=angle;}
 const neckUp=v(0,-Math.sin((low+high)/2),-Math.cos((low+high)/2));p.joints.neck=add(shoulders,mul(neckUp,.115));p.joints.head=add(shoulders,mul(neckUp,.235));
 // A pronated pressing hand faces the feet. Rotate the palm about the existing shaft.
 const working=p.handholds!.right!,reach=unit(sub(p.joints.rightWrist,p.joints.rightElbow));
 const palm=unit(cross(working.axis,reach));
 working.palmNormal=palm.z>=0?palm:mul(palm,-1);
 working.thumb=unit(cross(working.palmNormal,reach));
 delete p.handholds!.left;p.dumbbells=p.dumbbells!.filter(w=>w.id==='right');
 const direction=unit(v(-.85,.35,.25));raiseArm(p,'left',direction,direction);openHand(p,'left',direction,v(0,1,0));
 p.camera={yaw:53,pitch:20,viewBox:'-70 65 485 300'};return p;
},stages('胸侧单手持铃、另一臂展开','保持躯干稳定、单侧上推','右臂伸展、控制下降'),4100);
const jerkDip=cleanChannel([[0,0],[.14,.12],[.24,0],[.36,.16],[.42,.16],[.60,0],[1,0]]),jerkReach=cleanChannel([[0,0],[.17,0],[.30,1],[.64,1],[.89,0],[1,0]]),jerkHeels=cleanChannel([[0,0],[.18,0],[.25,1],[.34,0],[1,0]]);
function jerkTemplate(halfGrip:number,rackRise:number,lockoutRise:number){return study('push-jerk','Push Jerk','杠铃借力挺','采用双脚保持原站位的推挺：小幅屈膝预载、蹬腿送杠，随后二次屈膝钻到杠下并伸肘接住，再站直和控制回架。',phase=>{
 const t=norm(phase),reach=jerkReach(t),dip=jerkDip(t),pitch=-.45*jerkHeels(t),source=overheadStudy.pose(Math.acos(Math.max(-1,Math.min(1,1-2*reach)))/(2*Math.PI)),feet=[plantedAnkle(v(-.18,.07,0),pitch),plantedAnkle(v(.18,.07,0),pitch)] as const,offset=v(0,feet[0].y-.07-dip,-.025*dip/.16),p=accessoryPose(source.joints);
 for(const name of ['head','neck','leftHip','rightHip','leftShoulder','rightShoulder','leftElbow','rightElbow','leftWrist','rightWrist'] as const)p.joints[name]=add(p.joints[name],offset);
 const regularCenter=add(add(source.bar!.center,offset),v(0,lockoutRise*reach,0)), rackOffset=v(0,rackRise*(1-reach),0), center=add(regularCenter,rackOffset);
 for(const[side,sign]of SIDES){const ankle=feet[sign<0?0:1];p.joints[`${side}Knee`]=bendJoint(p.joints[`${side}Hip`],ankle,BODY.thigh,BODY.shin,v(sign*.22,0,1));foot(p,side,ankle,v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));const lateral=v(sign*halfGrip,0,0),hold=add(center,lateral);
  grip(p,side,add(regularCenter,lateral),X,v(sign*.5,-1,.3));
  const wrist=blend(add(hold,v(0,-.04,-.06)),add(p.joints[`${side}Wrist`],rackOffset),reach);
  p.joints[`${side}Wrist`]=wrist;
  p.joints[`${side}Elbow`]=bendJoint(p.joints[`${side}Shoulder`],wrist,BODY.upperArm,BODY.forearm,v(sign*.2,0,1));
  const hand=unit(sub(hold,wrist)),normal=unit(cross(X,hand));
  (p.handholds??={})[side]={center:hold,axis:X,grip:'pronated',palmNormal:normal,thumb:mul(unit(cross(normal,hand)),sign)};
 }
 p.bar={...source.bar!,center,depthPolicy:'physical',grip:'pronated'};p.grips={left:p.handholds!.left!.center,right:p.handholds!.right!.center};p.camera={yaw:40,pitch:10,viewBox:'-55 -25 470 395'};return p;
},[{phase:0,label:'稳定前架'},{phase:.14,label:'第一次屈膝预载'},{phase:.25,label:'蹬腿伸踝送杠'},{phase:.38,label:'二次屈膝、伸肘接杠'},{phase:.60,label:'站直、头顶锁定'},{phase:.89,label:'控制回到前架'}],3700);}
export const pushJerkStudy=jerkTemplate(.412,.070,.029);
// The split jerk has its own stance and the original rack and catch positions.
export const splitJerkBase=jerkTemplate(.33,.0635,.05);
export const strengthPush360Studies=[arnoldPressStudy,singleArmDumbbellBenchPressStudy,pushJerkStudy] as const;
