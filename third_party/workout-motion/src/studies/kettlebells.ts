import { add, bendJoint, blend, BODY, cross, dot, mul, sub, unit, v } from "./rig.js";
import type { StudyPose } from "./rig.js";
import { body, cycle, SIDES, stages, study, X } from "./expansion-common.js";
import { grip } from "./machine-common.js";
import { cleanChannel } from "./clean.js";
import { bellAtGrip } from "./kettlebell-geometry.js";
import { applyTorsoCurve } from "./torso-curve.js";
import { foot } from "./bodyweight-common.js";

const phaseOf=(phase:number)=>phase-Math.floor(phase);
function base(hips=v(0,.918,0),lean=0,width=.20):StudyPose {
  return {joints:body(hips,v(0,Math.cos(lean),Math.sin(lean)),[v(-width,.07,0),v(width,.07,0)]),feet:"air",surfaceFeet:true,exactSurfaceContours:true,
    shorts:{hipFlexion:true,anchoredWaist:true},localOcclusion:{hips:true,elbows:true,shoulders:true},anatomy:{surfaceArms:true},camera:{yaw:52,pitch:10,viewBox:"-10 0 390 350"}};
}
function ballisticBase(h:number):StudyPose {
 const pose=base(v(0,.89-.125*h,-.28*h),.98*h,.38);
 for(const[side,sign]of SIDES){const j=pose.joints;
  j[`${side}Knee`]=bendJoint(j[`${side}Hip`],j[`${side}Ankle`],BODY.thigh,BODY.shin,v(sign*1.4,0,1));
  foot(pose,side,j[`${side}Ankle`],unit(v(sign*.20,0,1)),v(0,1,0));
 }
 return pose;
}
const swingHinge=cleanChannel([[0,1],[.26,0],[.46,0],[.67,0],[1,1]]);
const swingAngle=cleanChannel([[0,-.53],[.18,.20],[.43,1.53],[.64,.94],[.80,.10],[1,-.53]]);
export const twoHandKettlebellSwingStudy=study("two-hand-kettlebell-swing","Two-hand Kettlebell Swing","双手壶铃摆动","双脚固定，髋后坐接住后摆；伸髋驱动铃体浮到胸高，回程先落臂再屈髋",phase=>{
  const t=phaseOf(phase),h=swingHinge(t),angle=swingAngle(t),pose=ballisticBase(h);
  const shoulder=blend(pose.joints.leftShoulder,pose.joints.rightShoulder,.5),down=v(0,-Math.cos(angle),Math.sin(angle));
  const center=add(shoulder,mul(down,.621));
  for(const[side,sign]of SIDES) {grip(pose,side,add(center,v(sign*.054,0,0)),X,blend(v(sign*.5,-.2,-1),v(-sign*2,-.3,1),h));pose.handholds![side]!.grip="pronated";}
  pose.kettlebells=[bellAtGrip("two-hand",center,X,down,true)];
  return pose;
},[{phase:0,label:"髋后坐接后摆"},{phase:.26,label:"伸髋驱动"},{phase:.43,label:"胸高浮起"},{phase:.80,label:"落臂再屈髋"}],2100);

/** The ball rests against the outside of the forearm; the handle passes
 * diagonally through the fist, keeping a neutral wrist at rack and lockout. */
function supportedBell(pose:StudyPose,side:"left"|"right",amount=1,hanging=v(0,-1,0)) {
  const sign=side==="right"?1:-1,j=pose.joints,hold=pose.handholds![side]!;
  const reach=unit(sub(j[`${side}Wrist`],j[`${side}Elbow`]));
  const outward=unit(sub(v(sign,0,0),mul(reach,sign*reach.x)));
  const supported=add(mul(outward,.746),mul(reach,-Math.sqrt(1-.746**2))),down=unit(blend(hanging,supported,amount));
  const hint=add(mul(outward,Math.cos(amount*Math.PI/2)),mul(cross(reach,outward),Math.sin(amount*Math.PI/2)));
  const axis=unit(sub(hint,mul(down,dot(hint,down))));
  hold.axis=axis;hold.grip="pronated";hold.palmNormal=mul(unit(cross(axis,reach)),-1);hold.thumb=axis;
  return bellAtGrip(side,hold.center,axis,down);
}
function freeArm(pose:StudyPose,phase:number,wide=false) {
  const s=pose.joints.leftShoulder,center=add(s,v(wide?-.25:-.11,wide?-.565:-.603,-.035+.055*Math.sin(phase*Math.PI*2)));
  grip(pose,"left",center,v(0,0,1),v(-.2,0,-1));delete pose.handholds!.left;
}
const cleanHinge=cleanChannel([[0,1],[.26,0],[.62,0],[.80,.18],[1,1]]);
const cleanY=cleanChannel([[0,.565],[.20,.82],[.33,1.23],[.45,1.385],[.61,1.385],[.72,1.19],[.84,.80],[1,.565]]);
const cleanZ=cleanChannel([[0,-.20],[.22,.32],[.33,.34],[.45,.205],[.61,.205],[.76,.38],[1,-.20]]);
const cleanX=cleanChannel([[0,.09],[.26,.16],[.45,.29],[.61,.29],[.81,.16],[1,.09]]);
const cleanCatch=cleanChannel([[0,0],[.29,0],[.46,1],[.62,1],[.79,0],[1,0]]);
export const singleArmKettlebellCleanStudy=study("single-arm-kettlebell-clean","Single-arm Kettlebell Clean","单臂壶铃翻铃","右手髋驱动起铃，近身收弧并穿手进入前架；铃体贴前臂外侧，解架还原",phase=>{
  const t=phaseOf(phase),h=cleanHinge(t),pose=ballisticBase(h);
  const center=v(cleanX(t)-.075*h,cleanY(t)-.028,cleanZ(t));
  grip(pose,"right",center,X,blend(blend(v(.65,-1,1),v(-2,-.3,1),h),v(.1,-1,.3),cleanCatch(t)));
  const reach=unit(sub(pose.joints.rightWrist,pose.joints.rightElbow));
  pose.kettlebells=[supportedBell(pose,"right",cleanCatch(t),reach)];freeArm(pose,t,true);
  return pose;
},[{phase:0,label:"髋后摆预载"},{phase:.29,label:"近身屈肘收弧"},{phase:.49,label:"穿手接前架"},{phase:.80,label:"解架接回摆"}],3100);

export const singleArmKettlebellStrictPressStudy=study("single-arm-kettlebell-strict-press","Single-arm Kettlebell Strict Press","单臂壶铃严格推举","右手从前架推至头顶，膝髋保持稳定；铃体靠前臂外侧，受控降回架位",phase=>{
  const t=phaseOf(phase),a=cycle(t),pose=base();
  const shoulder=pose.joints.rightShoulder,center=add(shoulder,v(.09-.075*a,-.023+.66235*a,.205-.190*a));
  grip(pose,"right",center,X,v(.1+.55*a,-1,.3-.5*a));pose.kettlebells=[supportedBell(pose,"right")];freeArm(pose,0);
  return pose;
},stages("稳定前架","伸肘向上推","头顶伸展锁定"),3900);

const pushDip=cleanChannel([[0,0],[.16,1],[.32,0],[1,0]]);
const pushReach=cleanChannel([[0,0],[.19,0],[.31,.45],[.45,1],[.58,1],[.85,0],[1,0]]);
export const singleArmKettlebellPushPressStudy=study("single-arm-kettlebell-push-press","Single-arm Kettlebell Push Press","单臂壶铃借力推举","从右手前架小幅屈膝，蹬腿接伸肘推至头顶；不二次钻入下蹲，控制回架",phase=>{
  const t=phaseOf(phase),d=pushDip(t),a=pushReach(t),pose=base(v(0,.918-.115*d,-.025*d),.025*d);
  const shoulder=pose.joints.rightShoulder,center=add(shoulder,v(.09-.075*a,-.023+.66235*a,.205-.190*a));
  grip(pose,"right",center,X,v(.1+.55*a,-1,.3-.5*a));pose.kettlebells=[supportedBell(pose,"right")];freeArm(pose,0);
  return pose;
},[{phase:0,label:"稳定前架"},{phase:.16,label:"一次屈膝预载"},{phase:.31,label:"蹬腿接上推"},{phase:.48,label:"头顶伸展锁定"}],2900);

const snatchHinge=cleanChannel([[0,1],[.26,0],[.65,0],[.82,.22],[1,1]]);
const snatchY=cleanChannel([[0,.565],[.20,.85],[.30,1.35],[.39,1.78],[.46,2.04735],[.59,2.04735],[.72,1.40],[.84,.83],[1,.565]]);
const snatchZ=cleanChannel([[0,-.20],[.20,.32],[.30,.34],[.39,.20],[.46,.015],[.59,.015],[.73,.44],[.84,.38],[1,-.20]]);
const snatchX=cleanChannel([[0,.09],[.30,.28],[.46,.215],[.59,.215],[.75,.28],[1,.09]]);
const snatchCatch=cleanChannel([[0,0],[.31,0],[.46,1],[.61,1],[.78,0],[1,0]]);
export const singleArmKettlebellSnatchStudy=study("single-arm-kettlebell-snatch","Single-arm Kettlebell Snatch","单臂壶铃抓举","右手髋驱动后近身屈肘上引，穿手将铃接到头顶；受控解锁后回摆，需先掌握壶铃基础",phase=>{
  const t=phaseOf(phase),h=snatchHinge(t),pose=ballisticBase(h);
  grip(pose,"right",v(snatchX(t)-.075*h,snatchY(t)-.028,snatchZ(t)),X,blend(v(.65,-1,-.2),v(-2,-.3,1),h));
  const reach=unit(sub(pose.joints.rightWrist,pose.joints.rightElbow));
  pose.kettlebells=[supportedBell(pose,"right",snatchCatch(t),reach)];freeArm(pose,t,true);
  return pose;
},[{phase:0,label:"髋后摆预载"},{phase:.30,label:"近身屈肘上引"},{phase:.49,label:"穿手过顶固定"},{phase:.76,label:"解锁接回摆"}],3300);

export const kettlebellHaloStudy=study("kettlebell-halo","Kettlebell Halo","壶铃绕头","双手倒置握角，从胸前沿较高弧线绕过头顶两侧和脑后；双肘连续抬落，头部保持稳定",phase=>{
  const t=phaseOf(phase),angle=t*Math.PI*2,s=Math.sin(angle),c=Math.cos(angle),pose=base();
  // A high arc leaves room for both forearms above the crown. The handle yaws
  // back and forth without exchanging the hands' sides behind the head.
  const center=v(.08*s,1.53+.34*(1-c)/2+.352*s*s,.34*c),up=v(0,-1,0),yaw=.6*s;
  const axis=v(Math.cos(yaw),0,-Math.sin(yaw));
  const bell={...bellAtGrip("halo",add(center,mul(up,.165)),axis,mul(up,-1)),handleRise:.24,handleHalfWidth:.10};
  for(const[side,sign]of SIDES) {
    const contact=add(add(center,mul(axis,sign*bell.handleHalfWidth)),mul(up,.147));
    grip(pose,side,contact,up,v(sign,1-1.5*c,0));
    pose.handholds![side]!.grip="pronated";pose.handholds![side]!.palmNormal=mul(axis,-sign);pose.handholds![side]!.thumb=mul(up,-1);
  }
  pose.kettlebells=[bell];pose.camera={yaw:35,pitch:10,viewBox:"-10 0 390 350"};return pose;
},[{phase:0,label:"胸前倒置握角"},{phase:.25,label:"绕过右侧"},{phase:.50,label:"经过脑后"},{phase:.75,label:"绕过左侧"}],5200);

export const kettlebellWindmillStudy=study("kettlebell-windmill","Kettlebell Windmill","壶铃风车","右臂持铃保持向上，脚尖朝左、髋向右后折叠；左手沿左腿内侧下行，胸廓转开后原路站起",phase=>{
  const a=cycle(phaseOf(phase)),up=unit(v(-.80*a,1-.33*a,.24*a)),hips=v(.08*a,.918-.093*a,-.18*a),pose=base(hips,0,.24);
  const hipSide=unit(sub(X,mul(up,up.x))),forward=v(-Math.SQRT1_2,0,Math.SQRT1_2),normal=v(0,1,0);
  for(const[side,sign]of SIDES) {
    const j=pose.joints; j[`${side}Hip`]=add(hips,mul(hipSide,sign*BODY.hipHalf));
    j[`${side}Knee`]=bendJoint(j[`${side}Hip`],j[`${side}Ankle`],BODY.thigh,BODY.shin,forward);
    j[`${side}Toe`]=add(j[`${side}Ankle`],add(mul(forward,.17),mul(normal,-.045)));
    (pose.footFrames??={})[side]={forward,normal};
  }
  applyTorsoCurve(pose,{pelvisUp:up,flexion:0,twist:.80*a});
  const shoulder=pose.joints.rightShoulder;
  grip(pose,"right",add(shoulder,v(.012,.6398,0)),X,v(1,0,-.25));pose.kettlebells=[supportedBell(pose,"right")];
  const left=pose.joints.leftShoulder,target=blend(add(left,v(-.055,-.604,.03)),add(pose.joints.leftKnee,v(.09,-.045,.05)),a);
  const contact=add(left,mul(unit(sub(target,left)),.606));
  grip(pose,"left",contact,v(0,0,1),v(-1,0,.4));delete pose.handholds!.left;
  pose.camera={yaw:18,pitch:11,viewBox:"-5 -5 390 355"};return pose;
},stages("右臂过顶固定","髋向右后折叠","胸廓转开下探"),5100);

/** Camera follows .60 m/cycle; stance soles remain fixed in world space. */
function carryStep(phase:number) {
  const t=phaseOf(phase);if(t<.60)return v(0,.07,.20-.60*t);
  const s=(t-.60)/.40,ease=s*s*(3-2*s);
  return v(0,.07+.105*Math.sin(Math.PI*s)**2,-.16+.36*ease-.24*(2*s**3-3*s*s+s));
}
function walkingBase(phase:number, transfer=true):StudyPose {
  const t=phaseOf(phase),hips=v(transfer?-.080*Math.sin(2*Math.PI*(t-.05)):.010*Math.sin(2*Math.PI*t),.896+.006*Math.cos(4*Math.PI*t),0);
  const ankles=[add(carryStep(t),v(-.135,0,0)),add(carryStep(t+.5),v(.135,0,0))] as const;
  const pose=base(hips,.025);pose.joints=body(hips,v(0,Math.cos(.025),Math.sin(.025)),ankles);
  for(const[side,sign]of SIDES)foot(pose,side,ankles[sign===-1?0:1]);
  pose.groundContacts=[];pose.camera={yaw:52,pitch:10,viewBox:"-10 0 390 350"};return pose;
}
const walkingStages=[{phase:0,label:"左脚承重迈步"},{phase:.25,label:"连续前进"},{phase:.5,label:"右脚承重迈步"},{phase:.75,label:"连续换步"}];
export const suitcaseCarryStudy=study("suitcase-carry","Suitcase Carry","单侧提箱行走","右手在体侧提单只壶铃，躯干保持直立；左右脚连续迈步，承重鞋底在世界坐标中固定",phase=>{
  const t=phaseOf(phase),pose=walkingBase(t),center=add(pose.joints.rightShoulder,v(.16,-.607,.005));
  grip(pose,"right",center,v(0,0,1),v(1,0,-.2));
  pose.handholds!.right!.grip="pronated";pose.handholds!.right!.palmNormal=v(-1,0,0);
  pose.kettlebells=[bellAtGrip("right",center,v(0,0,1),v(0,-1,0))];freeArm(pose,t);return pose;
},walkingStages,1800);

export function rackWalkFrame(phase: number, transfer: boolean) {
  const pose=walkingBase(phaseOf(phase),transfer);
  for(const[side,sign]of SIDES)grip(pose,side,add(pose.joints[`${side}Shoulder`],v(sign*.09,-.023,.205)),X,v(sign*.1,-1,.3));
  pose.kettlebells=SIDES.map(([side])=>supportedBell(pose,side));return { ...pose, occlusion:'surface' as const, supportOcclusion:true };
}
export const kettlebellRackCarryStudy=study("kettlebell-rack-carry","Double Kettlebell Rack Carry","双壶铃前架行走","两只壶铃稳定贴前臂外侧，双肘向下收在肋旁；保持直立迈步，不以身体后仰托铃",phase => rackWalkFrame(phase,true),walkingStages,1900);

export const overheadKettlebellCarryStudy=study("overhead-kettlebell-carry","Single-arm Overhead Kettlebell Carry","单臂壶铃过顶行走","右臂在头顶稳定伸展，铃体贴前臂外侧；躯干直立连续迈步，保持肩、肘和负重的上下支撑",phase=>{
  const t=phaseOf(phase),pose=walkingBase(t),center=add(pose.joints.rightShoulder,v(.012,.6398,0));
  grip(pose,"right",center,X,v(1,0,-.25));pose.kettlebells=[supportedBell(pose,"right")];freeArm(pose,t);return pose;
},walkingStages,2000);

export const kettlebellStudies=[twoHandKettlebellSwingStudy,singleArmKettlebellCleanStudy,singleArmKettlebellStrictPressStudy,singleArmKettlebellPushPressStudy,singleArmKettlebellSnatchStudy,kettlebellHaloStudy,kettlebellWindmillStudy,suitcaseCarryStudy,kettlebellRackCarryStudy,overheadKettlebellCarryStudy] as const;
