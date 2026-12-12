import { add, BODY, cross, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { benchPose, body, cycle, dumbbell, hold, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { idleArm } from './cable-common.js';
import { grip, pad, plantSeatedFeet, rod, roller, seated } from './machine-common.js';
import { foot, supportHand } from './bodyweight-common.js';
import { scapularPullUpStudy } from './priority-gym.js';
import { preacher } from './machines-accessory.js';
import { singleArmDumbbellRowStudy } from './dumbbell-expansion.js';
import { accessoryPose } from './accessory-upper.js';

export const reverseBarbellCurlStudy=study('reverse-barbell-curl','Reverse Barbell Curl','正握杠铃弯举','双手正握直杆，上臂贴近身体，围绕肘部将杆举向胸前再受控下放。',p=>{
 const a=cycle(p),pose=accessoryPose(),angle=-1.27+2.12*a,j=pose.joints,reach=v(0,Math.sin(angle),Math.cos(angle));
 for(const[side,sign]of SIDES){j[`${side}Elbow`]=add(j[`${side}Shoulder`],v(sign*.055,-Math.sqrt(BODY.upperArm**2-.055**2-.045**2),.045));j[`${side}Wrist`]=add(j[`${side}Elbow`],mul(reach,BODY.forearm));const h=hold(j[`${side}Elbow`],j[`${side}Wrist`],X,v(0,-Math.cos(angle),Math.sin(angle)));(pose.handholds??={})[side]=h;}
 const h=pose.handholds!.right!.center;pose.bar={center:v(0,h.y,h.z),halfLength:.70,plateRadius:.13,support:'hands',grip:'pronated',depthPolicy:'physical'};return pose;
},stages('正握、杆在髋前','保持上臂屈肘','杆至胸前'),3900);
function wristPose(p:number,extension:boolean):StudyPose {
 const pose=seated(.61,.65,false);plantSeatedFeet(pose);Object.assign(pose,{surfaceFeet:true,exactSurfaceContours:true,localOcclusion:{hips:true,handheld:true,elbows:true}});const j=pose.joints;
 j.rightElbow=add(j.rightShoulder,v(0,-.29,Math.sqrt(BODY.upperArm**2-.29**2)));j.rightWrist=add(j.rightElbow,v(0,0,BODY.forearm));
 const angle=(extension?-.62:-.72)+(extension?1.24:1.44)*cycle(p),direction=v(0,Math.sin(angle),Math.cos(angle)),center=add(j.rightWrist,mul(direction,.062));
 pose.handholds={right:{center,axis:X,grip:'pronated',palmNormal:mul(v(0,Math.cos(angle),-Math.sin(angle)),extension?-1:1)}};pose.dumbbells=[dumbbell('wrist',center,X,.06)];
 const support=add(j.rightElbow,v(0,-.055,.11));pose.apparatus={...pose.apparatus,pads:[...pose.apparatus!.pads!,{...pad('forearm-support',support,Z,.22,.17),armSupport:true}],rods:[...pose.apparatus!.rods!,rod('forearm-support-post',v(support.x,.03,support.z),add(support,v(0,-.065,0)))]};idleArm(pose,'left');pose.camera={yaw:65,pitch:14,viewBox:'-25 80 420 285'};return pose;
}
export const dumbbellWristCurlStudy=study('dumbbell-wrist-curl','Dumbbell Wrist Curl','哑铃腕屈','坐姿前臂贴在支撑垫上，掌心向上；保持肘和前臂不动，只让手与哑铃绕腕屈起。',p=>wristPose(p,false),stages('掌心向上、手垂下','腕部屈起','腕屈顶端'),3700);
export const dumbbellWristExtensionStudy=study('dumbbell-wrist-extension','Dumbbell Wrist Extension','哑铃腕伸','坐姿前臂固定支撑，掌心向下；手从下垂位向手背方向抬起，再控制下降。',p=>wristPose(p,true),stages('掌心向下、手垂下','手背向上抬起','腕伸顶端'),3700);
export const platePinchHoldStudy=study('plate-pinch-hold','Plate Pinch Hold','杠铃片捏握保持','双手在片组上缘捏握，拇指与手指位于相对两面，片组悬空静止保持。',()=>{
 const pose=accessoryPose();pose.apparatus={rollers:[]};
 for(const[side,sign]of SIDES){const center=v(sign*.41,.82,0);grip(pose,side,center,X,v(sign,-.1,.05));(pose.pinches??={})[side]={edge:center,normal:X,down:mul(Y,-1),halfThickness:.018};pose.apparatus.rollers=[...pose.apparatus.rollers!,roller(side+'-pinch-plate',add(center,v(0,-.165,0)),.036,.165,X)];}
 return pose;
},[{phase:0,label:'双手片缘捏握静持'}],4000,true);
export const deadHangStudy=study('dead-hang','Dead Hang','双手悬垂','双手正握固定横杠，肘自然伸直、双脚完全离地，维持静止悬垂。',()=>scapularPullUpStudy.pose(0),[{phase:0,label:'正握直臂悬垂'}],4000,true);
export const chinUpStudy=study('chin-up','Chin-up','反握引体向上','双手约肩宽反握固定横杠，肘向下前方收，拉至下巴过杠后缓慢下放。',p=>{
 const a=cycle(p),pose=scapularPullUpStudy.pose(0),height=1.57+.51*a,hips=v(0,height-BODY.torso,-.214*a);pose.joints=body(hips,Y,[add(hips,v(-.10,-.868,0)),add(hips,v(.10,-.868,0))]);delete pose.torsoShoulders;delete pose.torsoCurve;
 for (const [side, sign] of SIDES) {
   grip(pose, side, v(sign * .23, 2.20, 0), X, v(sign * .12, -.15, .8));
   const reach = unit(sub(pose.joints[`${side}Wrist`], pose.joints[`${side}Elbow`]));
   const palmNormal = unit(cross(reach, X));
   Object.assign(pose.handholds![side]!, { palmNormal, thumb: mul(unit(cross(palmNormal, reach)), sign) });
 }
 pose.bar={...pose.bar!,grip:'supinated'};return pose;
},stages('反握悬垂','肘向下拉','下巴高于横杠'),4300);
/** One rigid bent shaft: both palms sit on oblique sections, and plates stay coaxial. */
function ezBar(pose:StudyPose,radial:Vec3):void {
 const j=pose.joints,centers=SIDES.map(([side])=>add(j[`${side}Wrist`],mul(unit(sub(j[`${side}Wrist`],j[`${side}Elbow`])),.05))),middle=mul(add(centers[0],centers[1]),.5);
 const xs=[-.70,-.36,-.28,-.12,0,.12,.28,.36,.70],zs=[0,0,.07,-.07,-.07,-.07,.07,0,0],points=xs.map((x,i)=>add(middle,add(v(x,0,0),mul(radial,zs[i]))));
 pose.apparatus={...pose.apparatus,rods:[...pose.apparatus?.rods??[],...points.slice(1).map((b,i)=>rod('ez-shaft-'+i,points[i],b,.012))]};
 for(const[i,[side,sign]]of SIDES.entries()){const axis=unit(add(X,mul(radial,sign*.875))),reach=unit(sub(j[`${side}Wrist`],j[`${side}Elbow`]));(pose.handholds??={})[side]={center:centers[i],axis,grip:'neutral',palmNormal:unit(cross(reach,axis))};}
 pose.dumbbells=SIDES.map(([side,sign])=>({id:'ez-load-'+side,center:add(middle,v(sign*.59,0,0)),axis:X,halfLength:.018,plateRadius:.12}));pose.localOcclusion={...pose.localOcclusion,handheld:true};
}
export const ezBarPreacherCurlStudy=study('ez-bar-preacher-curl','EZ-bar Preacher Curl','曲杆牧师凳弯举','上臂贴住整块斜垫，双手握曲杆斜段；屈肘举起，再沿弧线控制下降。',p=>{
 const pose=preacher(p,false,true);pose.apparatus={pads:pose.apparatus!.pads,rods:pose.apparatus!.rods!.filter(r=>['seat-post','base','rear-foot','front-foot','left-pad-post','right-pad-post'].includes(r.id))};delete pose.handholds;const reach=unit(sub(pose.joints.rightWrist,pose.joints.rightElbow));ezBar(pose,unit(cross(X,reach)));pose.surfaceFeet=true;pose.exactSurfaceContours=true;return pose;
},stages('曲杆低位、上臂贴垫','屈肘带动曲杆','曲杆接近肩前'),4000);
export const ezBarLyingTricepsExtensionStudy=study('ez-bar-lying-triceps-extension','EZ-bar Lying Triceps Extension','曲杆仰卧臂屈伸','仰卧长凳，上臂略向头后倾，曲杆下降到头后，再围绕肘部伸起。',p=>{
 const pose=benchPose(),theta=1.95-1.60*cycle(p);pose.apparatus!.pads=pose.apparatus!.pads!.map(p=>p.id==='back-pad'?{...p,center:{...p.center,y:.4644}}:p);pose.apparatus!.pads=[...pose.apparatus!.pads!,{...pad('head-support',v(0,.500,-.475),Z,.24,.25,Y,X,.035),headSupport:true}];pose.surfaceFeet=true;pose.exactSurfaceContours=true;pose.localOcclusion={hips:true,elbows:true,handheld:true};
 for(const[side]of SIDES){const j=pose.joints;j[`${side}Elbow`]=add(j[`${side}Shoulder`],mul(v(0,Math.cos(.35),-Math.sin(.35)),BODY.upperArm));j[`${side}Wrist`]=add(j[`${side}Elbow`],mul(v(0,Math.cos(theta),-Math.sin(theta)),BODY.forearm));}
 const reach=unit(sub(pose.joints.rightWrist,pose.joints.rightElbow));ezBar(pose,unit(cross(X,reach)));return pose;
},stages('屈肘、曲杆在头后','围绕肘部伸起','曲杆到上方'),4100);
export const dumbbellTricepsKickbackStudy=study('dumbbell-triceps-kickback','Dumbbell Triceps Kickback','哑铃俯身臂屈伸','左手与左膝稳定支撑长凳，右上臂保持在躯干旁，只将前臂向后伸直再屈回。',p=>{
 const pose=singleArmDumbbellRowStudy.pose(0),j=pose.joints;pose.apparatus!.pads=pose.apparatus!.pads!.map(p=>({...p,center:{...p.center,y:.3961}}));pose.apparatus!.rods=pose.apparatus!.rods!.map(r=>r.id.endsWith('-leg')?{...r,b:{...r.b,y:.3261}}:r);supportHand(pose,'left',v(-.20,.3961,j.leftShoulder.z+.070),v(-1,0,.2));const angle=-Math.PI/2+1.52*cycle(p);j.rightElbow=add(j.rightShoulder,mul(unit(v(.55,-.1,-1)),BODY.upperArm));j.rightWrist=add(j.rightElbow,mul(v(.51*Math.cos(angle),Math.sin(angle),-Math.sqrt(1-.51**2)*Math.cos(angle)),BODY.forearm));const h={...hold(j.rightElbow,j.rightWrist,unit(cross(X,sub(j.rightWrist,j.rightElbow))),X),grip:'neutral' as const};pose.handholds={right:h};pose.dumbbells=[dumbbell('kickback',h.center,h.axis,.07)];pose.surfaceFeet=true;pose.exactSurfaceContours=true;pose.localOcclusion={hips:true,elbows:true,handheld:true};const f=v(0,-Math.sin(.55),-Math.cos(.55));foot(pose,'left',j.leftAnkle,f,v(0,Math.cos(.55),-Math.sin(.55)));return pose;
},stages('屈肘、上臂在体侧','前臂向后伸','保持上臂、肘近伸直'),3800);
export const armAccessoryStudies=[reverseBarbellCurlStudy,dumbbellWristCurlStudy,dumbbellWristExtensionStudy,platePinchHoldStudy,deadHangStudy,chinUpStudy,ezBarPreacherCurlStudy,ezBarLyingTricepsExtensionStudy,dumbbellTricepsKickbackStudy] as const;
