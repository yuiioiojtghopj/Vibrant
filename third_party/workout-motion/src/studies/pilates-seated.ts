import { add, mul, unit, v } from './rig.js';
import { cycle, SIDES, stages, study, Y } from './expansion-common.js';
import { legTo } from './bodyweight-common.js';
import { raiseArm } from './accessory-upper.js';
import { groundPose, openHand } from './mobility-common.js';
import { applyTorsoCurve, torsoFrameAt } from './torso-curve.js';
import { norm } from './plyometric-common.js';
function seatedMat(lean=0,flexion=0,twist=0){const pose=groundPose(v(0,.1053,0),v(0,Math.cos(lean),Math.sin(lean)));for(const[side,s]of SIDES){const z=Math.sqrt(.868**2-.30**2-(.1053-.065)**2);legTo(pose,side,v(s*.40,.065,z),Y,Y,unit(v(-s*.30,0,-z)));}applyTorsoCurve(pose,{pelvisUp:v(0,Math.cos(lean),Math.sin(lean)),flexion,twist});pose.groundContacts=[];pose.camera={yaw:35,pitch:24,viewBox:'0 110 375 290'};return pose;}
export const pilatesSawStudy=study('pilates-saw','Pilates Saw','普拉提锯式','双腿分开坐稳，双臂展开；转向一侧并向前卷曲，让对侧手向脚外侧延伸，再回正后交替另一侧。',p=>{
 const turn=Math.sin(norm(p)*2*Math.PI),a=turn*turn,pose=seatedMat(.42*a,.58*a,.65*turn),frame=torsoFrameAt(pose,1);
 for(const[side,s]of SIDES){const active=(s<0?Math.max(turn,0)**2:Math.max(-turn,0)**2),sideward=mul(frame.side,s),reach=unit(v(-s*1.10,-.37,.65)),dir=unit(add(mul(sideward,1-active),mul(reach,active)));raiseArm(pose,side,dir,dir);openHand(pose,side,dir,frame.front);}return pose;
},[{phase:0,label:'长坐、双臂展开'},{phase:.25,label:'向右转体前伸'},{phase:.5,label:'回到正中'},{phase:.75,label:'向左转体前伸'}],6000);
export const pilatesSpineTwistStudy=study('pilates-spine-twist','Pilates Spine Twist','普拉提坐姿脊柱转体','采用分腿入门姿势长坐，骨盆保持稳定；双臂展开随胸廓左右旋转，保持脊柱延长。',p=>{
 const pose=seatedMat(0,0,.65*Math.sin(norm(p)*2*Math.PI)),frame=torsoFrameAt(pose,1);for(const[side,s]of SIDES){const dir=mul(frame.side,s);raiseArm(pose,side,dir,dir);openHand(pose,side,dir,frame.front);}return pose;
},[{phase:0,label:'直立长坐、双臂展开'},{phase:.25,label:'胸廓向右转'},{phase:.5,label:'回正'},{phase:.75,label:'胸廓向左转'}],4700);
export const pilatesSpineStretchStudy=study('pilates-spine-stretch-forward','Pilates Spine Stretch Forward','普拉提脊柱前伸展','分腿长坐、双臂向前；从胸廓逐渐向前卷曲，双手朝脚前方延长，再逐节回到直立。',p=>{
 const a=cycle(p),pose=seatedMat(.30*a,.75*a);for(const[side,s]of SIDES){const dir=unit(v(s*.08,-.65*a,1));raiseArm(pose,side,dir,dir);openHand(pose,side,dir,Y);}return pose;
},stages('长坐、双臂前伸','胸廓逐渐前卷','双臂向脚前方延长'),5000);
export const seatedPilatesStudies=[pilatesSawStudy,pilatesSpineTwistStudy,pilatesSpineStretchStudy] as const;
