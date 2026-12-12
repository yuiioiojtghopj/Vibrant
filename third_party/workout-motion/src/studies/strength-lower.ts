import { add, BODY, dot, mul, sub, unit, v } from './rig.js';
import { arm, body, cycle, SIDES, stages, study, X } from './expansion-common.js';
import { foot } from './bodyweight-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { groundPose, openHand } from './mobility-common.js';
import { sagittalLegFloor } from './floor-contact.js';
import { shoeGeometry } from './feet.js';
import { applyTorsoCurve, torsoFrameAt, torsoSurfaceLocal } from './torso-curve.js';

export function pistolPose(p:number, assisted=false){
 const a=cycle(p),lean=.05+.65*a,pose=accessoryPose(body(assisted?v(-.10,.925-.585*a,-.20*a):v(-.212,.922-.582*a,-.20*a),v(0,Math.cos(lean),Math.sin(lean)),[v(-.20,.07,0),v(assisted?.10:-.015,.07,0)])),j=pose.joints,angle=.35+1.27*a,direction=unit(v(.10,-Math.cos(angle),Math.sin(angle)));j.rightKnee=add(j.rightHip,mul(direction,BODY.thigh));const free=add(j.rightKnee,mul(direction,BODY.shin)),pitch=.15+1.42*a;foot(pose,'right',free,v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));foot(pose,'left',j.leftAnkle);
 for(const[side,s]of SIDES){raiseArm(pose,side,v(s*.12,-.08,.99),v(s*.06,-.04,1));openHand(pose,side,sub(j[`${side}Wrist`],j[`${side}Elbow`]),mul(X,s));}pose.camera={yaw:60,pitch:12,viewBox:'-45 -15 465 390'};return { ...pose, occlusion: 'surface' as const, supportOcclusion: true };
}
export const pistolSquatStudy=study('pistol-squat','Pistol Squat','手枪深蹲','左脚单腿支撑，右腿向前伸展离地；下蹲时髋膝一起弯曲，双臂前伸平衡，再单腿站起。',p=>pistolPose(p),stages('单腿支撑、另一腿离地','髋膝屈曲、另一腿前伸','深蹲低位保持平衡'),4400);

export const reverseNordicCurlStudy=study('reverse-nordic-curl','Reverse Nordic Curl','反向北欧屈膝','双膝支撑、前脚掌撑地且脚跟抬起，保持大腿和躯干成一直线向后倾，再从膝部发力回到高跪姿。',p=>{
 const a=cycle(p),angle=.60*a,up=v(0,Math.cos(angle),-Math.sin(angle)),probe=groundPose(v(0,.5,0));foot(probe,'left',v(-.10,0,0),v(0,-Math.sin(.7),-Math.cos(.7)),v(0,Math.cos(.7),-Math.sin(.7)));const ankleY=-Math.min(...shoeGeometry(probe,'left').points.map(point=>point.y));let kneeY=.05;
 for(let i=0;i<24;i++){const dy=ankleY-kneeY,shin=v(0,dy,-Math.sqrt(BODY.shin**2-dy**2));kneeY=.0002-sagittalLegFloor(mul(up,BODY.thigh),v(0,0,0),shin);}
 const knee=v(0,kneeY,0),hips=add(knee,mul(up,BODY.thigh)),pose=groundPose(hips,up);applyTorsoCurve(pose,{pelvisUp:up,flexion:0});
 for(const[side,s]of SIDES){pose.joints[`${side}Knee`]=add(knee,v(s*.10,0,0));const dy=ankleY-kneeY;foot(pose,side,v(s*.10,ankleY,-Math.sqrt(BODY.shin**2-dy**2)),v(0,-Math.sin(.7),-Math.cos(.7)),v(0,Math.cos(.7),-Math.sin(.7)));const surface=torsoSurfaceLocal(pose,side==='left'?.78:.50,-s*.10),raw=mul(X,-s),forward=unit(sub(raw,mul(surface.normal,dot(raw,surface.normal)))),center=add(surface.point,mul(surface.normal,.016)),wrist=add(sub(center,mul(forward,.05)),mul(surface.normal,.024));arm(pose.joints,side,wrist,add(add(v(s*.5,0,0),mul(up,-.4)),mul(torsoFrameAt(pose,.5).front,2)));pose.handContacts??={};pose.handContacts[side]={center,forward,normal:surface.normal};}
 pose.camera={yaw:69,pitch:15,viewBox:'-50 65 465 305'};return pose;
},stages('高跪、髋保持伸展','大腿和躯干一起后倾','受控后倾最深点'),4300);
export const lowerStrengthStudies=[pistolSquatStudy,reverseNordicCurlStudy] as const;
