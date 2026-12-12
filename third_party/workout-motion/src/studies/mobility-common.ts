import { add, BODY, dot, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { arm, body, SIDES, Y, Z } from './expansion-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { foot } from './bodyweight-common.js';
import { garmentGeometry } from './shorts.js';

export function groundPose(hips:Vec3,up=Y):StudyPose {
 const pose=accessoryPose(body(hips,up,[add(hips,v(-.10,-.85,0)),add(hips,v(.10,-.85,0))]));
 pose.camera={yaw:55,pitch:20,viewBox:'-30 105 430 260'};return pose;
}
export function clothFloor(pose:StudyPose){const g=garmentGeometry(pose);return Math.min(...[...g.pelvis,...g.legs.flatMap(l=>l.rings)].map(r=>r.center.y-Math.hypot(r.rx*r.side.y,r.rz*r.front.y)));}
export function openHand(pose:StudyPose,side:'left'|'right',forward:Vec3,normal:Vec3){const f=unit(forward);(pose.handContacts??={})[side]={center:add(pose.joints[`${side}Wrist`],mul(f,.05)),forward:f,normal:unit(sub(normal,mul(f,dot(f,normal))))};}
export function restArms(pose:StudyPose){for(const[side,s]of SIDES){raiseArm(pose,side,v(s*.2,-1,.05),v(s*.12,-.9,.3));openHand(pose,side,sub(pose.joints[`${side}Wrist`],pose.joints[`${side}Elbow`]),v(s,0,0));}}
/** A rear knee is fixed. The hip follows a true femur arc instead of stretching it. */
export function halfKneel(angle=.10,frontZ=.36):StudyPose {
 const rear=v(-.10,.0429,-.38),hips=add(v(0,rear.y,rear.z),mul(v(0,Math.cos(angle),Math.sin(angle)),BODY.thigh)),pose=groundPose(hips);
 pose.joints.leftKnee=rear;foot(pose,'left',add(rear,v(0,.10,-Math.sqrt(BODY.shin**2-.10**2))),v(0,-.3,-Math.sqrt(.91)),v(0,Math.sqrt(.91),-.3));
 const ankle=v(.15,.07,frontZ);pose.joints.rightAnkle=ankle;foot(pose,'right',ankle,Z,Y);
 // Reuse the fixed-length two-bone solver after the supported rear knee was set.
 const front=body(hips,Y,[pose.joints.leftAnkle,ankle]);pose.joints.rightKnee=front.rightKnee;
 for(const[side,s]of SIDES)arm(pose.joints,side,add(pose.joints[`${side}Shoulder`],v(s*.06,-.35,.22)),v(s,-.5,.2));
 pose.groundContacts=[v(-.20,0,-.38),v(.25,0,frontZ)];pose.camera={yaw:69,pitch:12,viewBox:'-25 75 430 285'};return pose;
}
