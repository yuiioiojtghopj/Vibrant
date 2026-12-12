import { add, cross, dot, mul, sub, unit, v } from './rig.js';
import { cycle, dumbbell, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { raiseArm } from './accessory-upper.js';
import { dumbbellCurlStudy } from './expansion-pull.js';
import { cleanChannel } from './clean.js';
import { norm } from './plyometric-common.js';
import { clamshellStudy } from './accessory-lower.js';
import { applyTorsoCurve, rotateAbout } from './torso-curve.js';
import { clothFloor, groundPose } from './mobility-common.js';
import { legTo, supportHand } from './bodyweight-common.js';
import { grip, roller } from './machine-common.js';
import { fixedGrip360 } from './gym360-common.js';

export const sideLyingDumbbellExternalRotationStudy=study('side-lying-dumbbell-external-rotation','Side-lying Dumbbell External Rotation','侧卧哑铃肩外旋','头部枕垫支撑、侧卧屈膝，卷巾托在上侧上臂与胸廓之间，肘屈约90度；从腹前持铃位置向上外旋前臂，再慢慢回落，身体不后滚。',phase=>{
 const a=cycle(phase),p=clamshellStudy.pose(0),up=v(0,.2,Math.sqrt(.96)),side=v(0,Math.sqrt(.96),-.2),upper=unit(add(add(mul(up,-1),mul(side,.45)),mul(X,.10))),front=unit(sub(X,mul(upper,dot(X,upper)))),reach=rotateAbout(front,upper,-(.10+1.05*a));
 p.apparatus={...p.apparatus,rollers:[roller('rolled-towel',v(.015,.460488,.194545),.16,.04176,X)],pads:p.apparatus!.pads!.map(q=>q.id==='head-cushion'?{...q,thickness:q.center.y}:q)};supportHand(p,'left',v(.56,0,.50),v(1,.4,-.3),X);raiseArm(p,'right',upper,reach);delete p.handContacts!.right;
 const center=add(p.joints.rightWrist,mul(reach,.05)),axis=upper,normal=unit(cross(axis,reach));p.handholds={right:{center,axis,grip:'neutral',palmNormal:normal,thumb:unit(cross(normal,reach))}};p.dumbbells=[dumbbell('right',center,axis,.065)];p.camera={yaw:42,pitch:25,viewBox:'-55 110 475 265'};return p;
},stages('侧卧、腹前持轻哑铃','上臂稳定、前臂向上外旋','外旋至舒适幅度'),4200);
function longSit360(height:number){
 const p=groundPose(v(0,height,0)),z=Math.sqrt(.868**2-(height-.065)**2-.08**2);applyTorsoCurve(p,{pelvisUp:Y,flexion:0});
 for(const[side,sign]of SIDES)legTo(p,side,v(sign*.18,.065,z),Y,Y,mul(Z,-1));return p;
}
let longSitHeight360:number|undefined;
export const singleArmDumbbellZPressStudy=study('single-arm-dumbbell-z-press','Single-arm Dumbbell Z Press','单臂哑铃坐地Z推举','双腿向前延长坐地、躯干保持直立，左掌轻撑身侧；右手从肩前推起哑铃至头顶，再控制下放，不靠蹬腿或后仰借力。',phase=>{
 const a=cycle(phase);if(longSitHeight360===undefined){let height=.11;for(let i=0;i<20;i++)height+=.0002-clothFloor(longSit360(height));longSitHeight360=height;}
 const p=longSit360(longSitHeight360),shoulder=p.joints.rightShoulder,center=add(shoulder,v(.12-.08*a,.02+.616*a,.25-.23*a));
 supportHand(p,'left',v(-.37,0,-.02),v(-1,.1,0));grip(p,'right',center,X,v(.8,-.2,-.3));const reach=unit(sub(p.joints.rightWrist,p.joints.rightElbow)),axis=unit(sub(X,mul(reach,dot(X,reach))));fixedGrip360(p,'right',axis);p.dumbbells=[dumbbell('right',center,axis,.075)];p.camera={yaw:-65,pitch:18,viewBox:'-45 60 460 300'};return p;
},stages('长坐、右手肩前持铃','躯干稳定、单臂上推','头顶伸臂后控制下放'),4200);
const zottmanLift=cleanChannel([[0,0],[.30,1],[.46,1],[.82,0],[1,0]]),zottmanRoll=cleanChannel([[0,0],[.30,0],[.46,1],[.82,1],[1,0]]);
export const zottmanCurlStudy=study('zottman-curl','Zottman Curl','佐特曼弯举','掌心朝前开始，旋后握屈肘上举；顶端连续转为掌心向下，以正握受控下放，再在底部转回起始握法。肘留在体侧小幅随动。',phase=>{
 const t=norm(phase),a=zottmanLift(t),roll=zottmanRoll(t),p=dumbbellCurlStudy.pose(.44*Math.acos(Math.max(-1,Math.min(1,1-2*a)))/Math.PI);
 for(const[side,sign]of SIDES){
  const shoulder=p.joints[`${side}Shoulder`],oldElbow=p.joints[`${side}Elbow`],forward=oldElbow.z-shoulder.z;
  const elbow=add(shoulder,v(sign*.12,-Math.sqrt(.305**2-.12**2-forward**2),forward));
  p.joints[`${side}Wrist`]=add(p.joints[`${side}Wrist`],sub(elbow,oldElbow));
  p.joints[`${side}Elbow`]=elbow;
  const reach=unit(sub(p.joints[`${side}Wrist`],elbow)),base=unit(sub(X,mul(reach,dot(X,reach)))),axis=rotateAbout(base,reach,sign*Math.PI*roll),normal=mul(unit(cross(axis,reach)),-1),center=add(p.joints[`${side}Wrist`],mul(reach,.05));
  p.handholds![side]={center,axis,grip:'neutral',palmNormal:normal,thumb:mul(unit(cross(normal,reach)),sign)};p.dumbbells=p.dumbbells!.map(w=>w.id===side?{...w,center,axis}:w);
 }
 p.camera={yaw:42,pitch:10,viewBox:'-40 0 450 365'};return p;
},[{phase:0,label:'自然站立、掌心朝前'},{phase:.18,label:'旋后握向上弯举'},{phase:.38,label:'顶端连续转掌'},{phase:.64,label:'正握受控下放'},{phase:.92,label:'底部转回起始握法'}],5200);
export const upperAccessory360Studies=[sideLyingDumbbellExternalRotationStudy,singleArmDumbbellZPressStudy,zottmanCurlStudy] as const;
