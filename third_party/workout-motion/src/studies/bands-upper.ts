import { joinStandingBand, joinSeatedBand } from './review-fixes360-common.js';
import { add, BODY, mul, unit, v } from './rig.js';
import { body, cycle, SIDES, stages, study, X, Y } from './expansion-common.js';
import { legTo, foot } from './bodyweight-common.js';
import { accessoryPose } from './accessory-upper.js';
import { groundPose } from './mobility-common.js';
import { attachBandHandle, bandAnchor, bandHandle, soleBandAnchor } from './bands-common.js';
import { shoeGeometry } from './feet.js';

export const bandSeatedRowStudy=study('band-seated-row','Resistance Band Seated Row','弹力带坐姿划船','坐在地面，弹力带绕过双脚前掌；躯干保持直立，将双手拉向腰侧，再控制伸臂。',p=>{
 const a=cycle(p),pose=groundPose(v(0,.1053,0)),z=Math.sqrt(.868**2-(.1053-.065)**2-.06**2);
 for(const[side,s]of SIDES){legTo(pose,side,v(s*.16,.065,z),Y,Y,v(0,0,-1));const shoe=shoeGeometry(pose,side),anchor=shoe.point(.10,s*.058,.012);bandHandle(pose,side,v(s*(.25+.05*a),.47-.09*a,.52-.38*a),anchor,v(s,-.3,-.8));pose.apparatus!.cables=[...pose.apparatus!.cables!,{id:side+'-foot-wrap',a:shoe.point(.10,-.058,.012),b:shoe.point(.10,.058,.012)}];}
 pose.camera={yaw:65,pitch:18,viewBox:'-65 100 480 270'};pose.camera={...pose.camera!,viewBox:'33 170 216 194'};joinSeatedBand(pose);return pose;
},stages('坐稳伸臂、带绕前掌','肘向后收、双手靠近腰侧','肘到身体两侧'),3900);
export const bandStandingChestPressStudy=study('band-standing-chest-press','Resistance Band Standing Chest Press','弹力带站姿推胸','弹力带固定在身后，分腿站稳；双手从胸侧向前推，躯干保持稳定，再缓慢屈肘还原。',p=>{
 const a=cycle(p),pose=accessoryPose(body(v(0,.85,0),Y,[v(-.18,.07,.25),v(.18,.07,-.25)]));
 for(const[side,s]of SIDES){foot(pose,side,pose.joints[`${side}Ankle`]);const anchor=v(s*.66,1.27,-.65);bandAnchor(pose,side,anchor);bandHandle(pose,side,v(s*(.37-.10*a),1.26+.08*a,.16+.475*a),anchor,v(s,-.35,-.25),X);}
 pose.camera={yaw:61,pitch:11,viewBox:'-80 -15 500 395'};pose.camera={...pose.camera!,viewBox:'65 70 272 284'};return pose;
},stages('分腿、双手胸侧','双臂向前推出','近伸肘、手在胸前'),3800);
export const bandStandingShoulderPressStudy=study('band-overhead-press','Resistance Band Overhead Press','弹力带站姿推肩','双脚踩住弹力带中段，双手在肩旁握柄；向头顶推起，肘接近伸直，再控制下降。',p=>{
 const a=cycle(p),pose=accessoryPose();for(const[side,s]of SIDES){foot(pose,side,pose.joints[`${side}Ankle`]);const anchor=soleBandAnchor(pose,side);bandHandle(pose,side,v(s*(.40-.15*a),1.47+.55*a,.13-.08*a),anchor,v(s,.1,-.25),X);}pose.camera={yaw:36,pitch:8,viewBox:'-45 -35 440 415'};pose.camera={...pose.camera!,viewBox:'76 23 193 324'};joinStandingBand(pose);return pose;
},stages('踩带、手柄肩侧','垂直向头顶推起','近伸肘过顶'),3900);
export const bandLatPulldownStudy=study('band-lat-pulldown','Resistance Band Lat Pulldown','弹力带高位下拉','坐稳后从高处拉伸弹力带，肘向下收到身体两侧，双手落至肩旁，再受控伸臂。',p=>{
 const a=cycle(p),pose=groundPose(v(0,.1053,0)),z=Math.sqrt(.868**2-(.1053-.065)**2-.06**2);
 for(const[side,s]of SIDES){legTo(pose,side,v(s*.16,.065,z),Y,Y,v(0,0,-1));const anchor=v(s*.45,1.72,.42);bandAnchor(pose,side,anchor);bandHandle(pose,side,v(s*(.32+.10*a),1.19-.49*a,.10+.02*a),anchor,v(s,-.25,-.1),X);}pose.camera={yaw:18,pitch:12,viewBox:'60 50 235 310'};return pose;
},stages('坐稳、双臂上伸','肘向下拉','双手至肩旁'),4000);
export const bandBicepsCurlStudy=study('band-biceps-curl','Resistance Band Biceps Curl','弹力带二头弯举','双脚踩带，肘保持在躯干两侧；弯肘将手柄抬向肩前，再控制伸肘下降。',p=>{
 const a=cycle(p),pose=accessoryPose(),angle=-1.25+2.40*a;
 for(const[side,s]of SIDES){foot(pose,side,pose.joints[`${side}Ankle`]);const elbow=add(pose.joints[`${side}Shoulder`],v(s*.14,-Math.sqrt(BODY.upperArm**2-.14**2),.0)),anchor=soleBandAnchor(pose,side);pose.joints[`${side}Elbow`]=elbow;pose.joints[`${side}Wrist`]=add(elbow,mul(v(0,Math.sin(angle),Math.cos(angle)),BODY.forearm));attachBandHandle(pose,side,anchor,X);}pose.camera={...pose.camera!,viewBox:'80 60 173 290'};joinStandingBand(pose);return pose;
},stages('双手低位、带有张力','肘部屈曲举起','手柄到肩前'),3600);
export const bandTricepsPushdownStudy=study('band-triceps-pushdown','Resistance Band Triceps Pushdown','弹力带三头下压','弹力带固定在前上方，肘保持靠近身体；伸肘向下拉到髋前，再控制回到屈肘位。',p=>{
 const a=cycle(p),pose=accessoryPose(),angle=.15-1.55*a;
 for(const[side,s]of SIDES){foot(pose,side,pose.joints[`${side}Ankle`]);const elbow=add(pose.joints[`${side}Shoulder`],v(s*.11,-Math.sqrt(BODY.upperArm**2-.11**2-.07**2),.07)),anchor=v(s*.40,2.0,.85);bandAnchor(pose,side,anchor);pose.joints[`${side}Elbow`]=elbow;pose.joints[`${side}Wrist`]=add(elbow,mul(unit(v(s*.28*a,Math.sin(angle),Math.cos(angle))),BODY.forearm));attachBandHandle(pose,side,anchor,X);}pose.camera={yaw:50,pitch:10,viewBox:'-75 -35 490 415'};pose.camera={...pose.camera!,viewBox:'22 22 220 335'};return pose;
},stages('肘靠近身体、屈肘握带','向下压动手柄，逐渐伸肘','手柄到髋前'),3600);
export const upperBandStudies=[bandSeatedRowStudy,bandStandingChestPressStudy,bandStandingShoulderPressStudy,bandLatPulldownStudy,bandBicepsCurlStudy,bandTricepsPushdownStudy] as const;
