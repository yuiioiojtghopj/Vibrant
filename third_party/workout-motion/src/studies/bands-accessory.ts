import { supportedStep } from './weight-transfer.js';
import { add, BODY, cross, dot, mul, sub, unit, v } from './rig.js';
import { body, cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { foot, legTo } from './bodyweight-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { openHand } from './mobility-common.js';
import { attachBandHandle, bandAnchor, bandHandle, bandLine } from './bands-common.js';
import { plantSeatedFeet, roller, seated } from './machine-common.js';
import { shoeGeometry } from './feet.js';
import { norm } from './plyometric-common.js';

export const bandSerratusPunchStudy=study('band-serratus-punch','Resistance Band Serratus Punch','弹力带前锯肌前推','弹力带固定在身后，双臂向前近伸直；保持肘角，让肩胛向前滑动把手柄再送远，再缓慢回收。',p=>{
 const a=cycle(p),pose=accessoryPose(),j=pose.joints;pose.torsoShoulders=mul(add(j.leftShoulder,j.rightShoulder),.5);
 for(const[side,s]of SIDES){foot(pose,side,j[`${side}Ankle`]);j[`${side}Shoulder`]=add(j[`${side}Shoulder`],v(0,0,.055*a));raiseArm(pose,side,v(s*.08,0,1),v(s*.08,.03,1));const anchor=v(s*.65,1.415,-.60);bandAnchor(pose,side,anchor);attachBandHandle(pose,side,anchor,Y);}pose.camera={yaw:68,pitch:10,viewBox:'0 25 355 330'};pose.camera={...pose.camera!,viewBox:'57 60 269 293'};return pose;
},stages('双臂前伸、肘角固定','肩胛向前滑动','手柄进一步远送'),3200);
export const bandExternalRotationStudy=study('band-bilateral-shoulder-external-rotation','Resistance Band Bilateral Shoulder External Rotation','弹力带双臂肩外旋','双肘靠近躯干并保持弯曲，双手握短带；前臂向两侧外转拉长弹力带，再受控收回。',p=>{
 const a=cycle(p),pose=accessoryPose(),angle=.05+.90*a,ends=[];
 for(const[side,s]of SIDES){foot(pose,side,pose.joints[`${side}Ankle`]);const upper=unit(v(s*.25,-1,.55)),elbow=add(pose.joints[`${side}Shoulder`],mul(upper,BODY.upperArm)),forward=unit(sub(Z,mul(upper,dot(Z,upper)))),outward=unit(cross(forward,upper)),direction=add(mul(forward,Math.cos(angle)),mul(outward,s*Math.sin(angle)));pose.joints[`${side}Elbow`]=elbow;pose.joints[`${side}Wrist`]=add(elbow,mul(direction,BODY.forearm));const center=add(elbow,mul(direction,BODY.forearm+.05));(pose.handholds??={})[side]={center,axis:Y,grip:'neutral'};ends.push(center);}bandLine(pose,'short-elastic',ends[0],ends[1],.018,Y);pose.camera={yaw:12,pitch:10,viewBox:'70 40 225 295'};return pose;
},stages('屈肘、短带胸腹前','保持肘位向外旋转','双手向两侧拉开'),3800);
function ankleSeat(pitch:number){const pose=seated(.61,0,false);plantSeatedFeet(pose);Object.assign(pose,{surfaceFeet:true,exactSurfaceContours:true,localOcclusion:{hips:true,elbows:true,handheld:true},shorts:{hipFlexion:true,anchoredWaist:true,continuousYoke:true}});foot(pose,'left',pose.joints.leftAnkle);legTo(pose,'right',v(.17,.27,.75),Y,v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));pose.camera={yaw:65,pitch:14,viewBox:'-25 95 390 265'};pose.camera={...pose.camera!,viewBox:'69 60 213 284'};return pose;}
export const bandAnkleDorsiflexionStudy=study('band-seated-ankle-dorsiflexion','Resistance Band Seated Ankle Dorsiflexion','弹力带坐姿踝背屈','坐在椅上，右小腿保持不动，弹力带绕前脚掌并固定于前方；脚尖向胫骨回勾，再缓慢放回。',p=>{
 const a=cycle(p),pose=ankleSeat(.12+1.02*a),shoe=shoeGeometry(pose,'right'),anchor=v(.17,.26,1.36),ends=[shoe.point(.085,-.060,.067),shoe.point(.085,.060,.067)];
 for(const[side,s]of SIDES){raiseArm(pose,side,v(s*.48,-.9,.2),v(s*.15,-.4,.9));openHand(pose,side,sub(pose.joints[`${side}Wrist`],pose.joints[`${side}Elbow`]),v(s,0,0));}
 pose.apparatus!.cables=[{id:'forefoot-top-wrap',a:ends[0],b:ends[1]}];for(let i=0;i<2;i++){const end=add(anchor,v(i?.10:-.10,0,0));bandAnchor(pose,'front-'+i,end);bandLine(pose,'ankle-band-'+i,ends[i],end,.012,Y);}pose.camera={...pose.camera!,viewBox:'-19 103 290 262'};return pose;
},stages('前足连带、脚尖略向前','小腿不动、脚尖回勾','踝背屈最高点'),3400);
export const bandAnklePlantarFlexionStudy=study('band-seated-plantar-flexion','Resistance Band Seated Plantar Flexion','弹力带坐姿跖屈','坐稳后双手持带，带绕右前脚掌下方；小腿保持不动，脚尖向前蹬出拉长带，再控制回勾。',p=>{
 const a=cycle(p),pose=ankleSeat(1.05-1.20*a),shoe=shoeGeometry(pose,'right'),ends=[shoe.point(.10,-.060,.012),shoe.point(.10,.060,.012)];
 for(const[i,[side,s]]of SIDES.entries())bandHandle(pose,side,v(s*.32,.88,.30),ends[i],v(s,-.3,.1),X);pose.apparatus!.cables=[...pose.apparatus!.cables!,{id:'forefoot-sole-wrap',a:ends[0],b:ends[1]}];pose.camera={...pose.camera!,viewBox:'51 103 220 255'};return pose;
},stages('双手持带、脚尖回勾','前脚掌向前蹬出','踝跖屈、带拉长'),3400);
export const bandMonsterWalkStudy=study('band-monster-walk','Resistance Band Monster Walk','弹力带斜向怪兽走','踝上套带，髋膝微屈；左右脚依次向斜前外侧迈步，再逐步退回，承重脚踩稳、双膝朝脚尖方向。',p=>{
 const t=norm(p)*4, step=Math.floor(t), moving=step%2===0?1:0;
 const rear=[v(-.20,.07,0),v(.20,.07,0)],front=[v(-.29,.07,.30),v(.29,.07,.30)];
 const start=step<2?rear:front,end=step<2?front:rear;
 const {feet,hip,up}=supportedStep([start[0],moving===0?end[1]:start[1]],moving,end[moving],t-step,.075,.68,true);
 const pose=accessoryPose(body(hip,up,feet)),j=pose.joints;
 const lateral=unit(cross(up,v(0,0,1)));
 for(const[side,s]of SIDES){
   j[`${side}Shoulder`]=add(add(hip,mul(up,.49)),mul(lateral,s*.20));
   foot(pose,side,j[`${side}Ankle`]);raiseArm(pose,side,add(mul(lateral,s*.55),mul(up,-.78)),v(-s*.15,.3,1));openHand(pose,side,sub(j[`${side}Wrist`],j[`${side}Elbow`]),v(s,0,0));}
 const centers=SIDES.map(([side])=>add(j[`${side}Ankle`],mul(unit(sub(j[`${side}Knee`],j[`${side}Ankle`])),.10))),across=unit(sub(centers[1],centers[0])),radial=unit(cross(across,Y)),axes=SIDES.map(([side])=>unit(sub(j[`${side}Knee`],j[`${side}Ankle`]))),radials=axes.map(axis=>unit(sub(radial,mul(axis,radial.x*axis.x+radial.y*axis.y+radial.z*axis.z))));pose.apparatus={rollers:SIDES.map(([side],i)=>roller(side+'-band-cuff',centers[i],.025,.070,axes[i]))};for(const s of[-1,1])bandLine(pose,'loop-'+s,add(centers[0],mul(radials[0],s*.070)),add(centers[1],mul(radials[1],s*.070)),.018,Y);pose.camera={yaw:30,pitch:14,viewBox:'45 35 275 310'};pose.camera={...pose.camera!,viewBox:'39 56 266 303'};return pose;
},[{phase:0,label:'微蹲、保持带张力'},{phase:.25,label:'右脚斜前迈出'},{phase:.5,label:'左脚跟上、宽站距'},{phase:.75,label:'右脚退回'},{phase:.99,label:'左脚退回完成循环'}],6400);
export const accessoryBandStudies=[bandSerratusPunchStudy,bandExternalRotationStudy,bandAnkleDorsiflexionStudy,bandAnklePlantarFlexionStudy,bandMonsterWalkStudy] as const;
