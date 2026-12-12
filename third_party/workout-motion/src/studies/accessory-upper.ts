import { routeStation } from './cable-common.js';
import { add, BODY, cross, dot, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { arm, cycle, neutralPairWeights, SIDES, stages, standing, study, X, Y, Z } from './expansion-common.js';
import { attachCableHandle, cableStation, idleArm } from './cable-common.js';
import { pad } from './machine-common.js';
import { chestSupportedDumbbellRowStudy } from './priority-gym.js';

export function accessoryPose(joints=standing()):StudyPose {return {joints,feet:'air',surfaceFeet:true,exactSurfaceContours:true,shorts:{hipFlexion:true,anchoredWaist:true,continuousYoke:true},localOcclusion:{hips:true,elbows:true,handheld:true},camera:{yaw:42,pitch:10,viewBox:'-30 -25 415 390'}};}

export function accessoryGrip(pose:StudyPose,side:'left'|'right',center:Vec3,axis:Vec3,pole:Vec3){
 const along=unit(axis),toward=sub(pose.joints[`${side}Shoulder`],center),radial=unit(sub(toward,mul(along,dot(toward,along))));
 arm(pose.joints,side,add(center,mul(radial,.06)),pole);(pose.handholds??={})[side]={center,axis:along,grip:'neutral'};
}
/** Forward kinematics keeps the authored elbow bend fixed during shoulder raises. */
export function raiseArm(pose:StudyPose,side:'left'|'right',upper:Vec3,lower:Vec3=upper){const j=pose.joints;j[`${side}Elbow`]=add(j[`${side}Shoulder`],mul(unit(upper),BODY.upperArm));j[`${side}Wrist`]=add(j[`${side}Elbow`],mul(unit(lower),BODY.forearm));}
export const inclineDumbbellYRaiseStudy=study('incline-dumbbell-y-raise','Incline Dumbbell Y Raise','上斜凳俯卧哑铃Y举','胸部固定贴合斜垫，双臂从悬垂向斜前上方举成Y，保持微屈肘后缓慢下降。',p=>{
 const a=cycle(p),pose=chestSupportedDumbbellRowStudy.pose(0);delete pose.handholds;delete pose.dumbbells;
 const angle=-Math.PI/2+(Math.PI/2+.68)*a;
 for(const[side,sign]of SIDES){const dir=unit(v(sign*(.24+.40*a),Math.sin(angle),Math.cos(angle)));raiseArm(pose,side,dir,unit(add(dir,v(0,.05,.03))));}
 pose.camera={yaw:57,pitch:13,viewBox:'-35 -25 420 385'};return neutralPairWeights(pose);
},stages('胸贴斜垫、双铃下垂','向斜前上方展开','双臂形成Y字'),4000);
export const cableYRaiseStudy=study('cable-y-raise','Cable Y Raise','站姿绳索Y举','双手各握对侧低位滑轮手柄，交叉绳索从身前向头上两侧拉成Y，控制回落。',p=>{
 const a=cycle(p),pose=accessoryPose(),angle=-1.22+2.12*a;
 for(const[side,sign]of SIDES){const direction=unit(v(sign*(.12+.62*a),Math.sin(angle),.39));raiseArm(pose,side,direction,add(direction,v(0,.06,.04)));
 const anchor=v(-sign*.85,.16,.66+sign*.085);cableStation(pose,side,anchor,1.96);attachCableHandle(pose,side,anchor,Z,.07);}
 pose.camera={yaw:18,pitch:9,viewBox:'-35 -35 430 405'};return routeStation(pose);
},stages('交叉低位握柄','斜向外上方拉起','头上两侧Y字'),4100);
export const dumbbellFrontRaiseStudy=study('dumbbell-front-raise','Dumbbell Front Raise','哑铃前平举','稳定站立，双臂微屈，从髋前沿前方弧线举至肩高，再控制放下。',p=>{
 const a=cycle(p),pose=accessoryPose(),angle=.14+1.36*a;
 for(const[side,sign]of SIDES)raiseArm(pose,side,v(sign*.24,-Math.cos(angle),Math.sin(angle)),v(sign*.15,-Math.cos(angle+.13),Math.sin(angle+.13)));
 return neutralPairWeights(pose);
},stages('髋前持铃','向前平稳抬起','双铃肩高'),3700);
export const cableShoulderInternalRotationStudy=study('cable-shoulder-internal-rotation','Cable Shoulder Internal Rotation','绳索肩内旋','近滑轮的右上臂贴体，肘维持约90度，前臂从外侧转向腹前，保持躯干稳定。',p=>{
 const pose=accessoryPose(),a=cycle(p),angle=.75-1.55*a,j=pose.joints,upper=v(.04,-Math.sqrt(BODY.upperArm**2-.04**2-.01**2),.01);
 j.rightElbow=add(j.rightShoulder,upper);const axis=unit(upper),forward=unit(sub(Z,mul(axis,dot(Z,axis)))),outward=unit(cross(forward,axis)),reach=add(mul(forward,Math.cos(angle)),mul(outward,Math.sin(angle)));
 j.rightWrist=add(j.rightElbow,mul(reach,BODY.forearm));idleArm(pose,'left');const anchor=v(.95,j.rightElbow.y,.25);cableStation(pose,'internal',anchor,1.68);attachCableHandle(pose,'right',anchor,Y,.075);pose.handholds!.right!.palmNormal=unit(cross(pose.handholds!.right!.axis,reach));pose.camera={yaw:-24,pitch:10,viewBox:'-50 -5 460 370'};return routeStation(pose);
},stages('前臂向外、肘贴体','围绕上臂向内旋','手柄到腹前'),4300);
export const bandPullApartStudy=study('band-pull-apart','Band Pull-apart','弹力带水平拉开','双臂在胸前近伸直持带，水平向两侧拉开，弹力带停在胸前后控制收回。',p=>{
 const a=cycle(p),pose=accessoryPose(),ends:Vec3[]=[];
 for(const[side,sign]of SIDES){const angle=.08+1.30*a;raiseArm(pose,side,v(sign*Math.sin(angle),-.05,Math.cos(angle)),v(sign*Math.sin(angle-.12),-.05,Math.cos(angle-.12)));const j=pose.joints,reach=unit(sub(j[`${side}Wrist`],j[`${side}Elbow`])),center=add(j[`${side}Wrist`],mul(reach,.05));(pose.handholds??={})[side]={center,axis:Y,grip:'neutral'};ends.push(center);}
 pose.apparatus={cables:[{id:'elastic-band',a:ends[0],b:ends[1]}]};pose.camera={yaw:16,pitch:8,viewBox:'-35 -20 430 385'};return pose;
},stages('胸前持带','双手水平拉开','两臂展开成T'),3900);
export const wallSlideStudy=study('wall-slide','Forearm Wall Slide','靠墙前臂滑举','面朝墙壁，前臂沿固定墙面向上滑动，保持肋骨和骨盆稳定，再缓慢滑回。',p=>{
 const a=cycle(p),pose=accessoryPose(),dy=-.18+.33*a,z=.23,dx=Math.sqrt(BODY.upperArm**2-dy*dy-z*z);
 for(const[side,sign]of SIDES){const j=pose.joints;j[`${side}Elbow`]=add(j[`${side}Shoulder`],v(sign*dx,dy,z));j[`${side}Wrist`]=add(j[`${side}Elbow`],v(0,BODY.forearm,0));(pose.handContacts??={})[side]={center:add(j[`${side}Wrist`],v(0,.05,.041)),forward:Y,normal:mul(Z,-1)};}
 pose.apparatus={pads:[{...pad('wall',v(0,1.05,.285),Y,2.1,1.1,mul(Z,-1),X,.03),backdrop:true}]};pose.camera={yaw:72,pitch:8,viewBox:'-15 -35 420 410'};return pose;
},stages('前臂贴墙','沿墙上滑','上滑至高位'),4400);
export const upperAccessoryStudies=[inclineDumbbellYRaiseStudy,cableYRaiseStudy,dumbbellFrontRaiseStudy,cableShoulderInternalRotationStudy,bandPullApartStudy,wallSlideStudy] as const;
