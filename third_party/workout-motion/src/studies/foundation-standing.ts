import { rod } from './machine-common.js';
import { add, BODY, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { body, cycle, SIDES, stages, study, Y, Z } from './expansion-common.js';
import { foot, forefootFrame } from './bodyweight-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { openHand } from './mobility-common.js';
import { pad, seated } from './machine-common.js';
import { garmentGeometry, garmentRingPoints } from './shorts.js';
import { smooth } from './plyometric-common.js';
function forwardArms(pose:ReturnType<typeof accessoryPose>){for(const[side,s]of SIDES){raiseArm(pose,side,v(s*.18,-.1,1),v(s*.10,.04,1));openHand(pose,side,sub(pose.joints[`${side}Wrist`],pose.joints[`${side}Elbow`]),Y);}}
export const bodyweightSplitSquatStudy=study('bodyweight-split-squat','Bodyweight Split Squat','徒手原地分腿蹲','双脚前后分开并保持位置，后脚跟抬起；屈髋屈膝下蹲，再伸腿回到高位。',p=>{
 const a=cycle(p),f=forefootFrame(-1.05),pose=accessoryPose(body(v(0,.84-.29*a,-.02),unit(v(0,1,.12*a)),[v(-.18,.07,.35),v(.18,f.height,-.35)]));foot(pose,'left',pose.joints.leftAnkle);foot(pose,'right',pose.joints.rightAnkle,f.forward,f.normal);forwardArms(pose);pose.camera={yaw:66,pitch:12,viewBox:'40 35 275 315'};return pose;
},stages('前后站稳、后脚跟抬起','髋膝屈曲下蹲','后膝接近地面'),4300);
const chair=seated(.61,.18,false).apparatus!;
// Clip actual cloth faces to the finite seat before solving seated contact.
function seatFloor(pose: StudyPose,cushion=false): number {
 const garment=garmentGeometry(pose),bounds: [keyof Vec3,number,number][]=[['x',1,cushion?.224:.24],['x',-1,cushion?.174:.24],['z',1,.10],['z',-1,cushion?.29:.32]];
 let low=Infinity;
 for(const chain of [garment.pelvis,...garment.legs.map(leg=>leg.rings)])for(let i=0;i<chain.length-1;i++){
  const first=garmentRingPoints(chain[i],64),second=garmentRingPoints(chain[i+1],64);
  for(let k=0;k<64;k++){
   let polygon=[first[k],first[(k+1)%64],second[(k+1)%64],second[k]];
   for(const [axis,sign,bound] of bounds){
    const clipped: Vec3[]=[];
    for(let j=0;j<polygon.length;j++){
     const a=polygon[j],b=polygon[(j+1)%polygon.length],da=bound-sign*a[axis],db=bound-sign*b[axis];
     if(da>=0)clipped.push(a);
     if((da>=0)!==(db>=0)){const t=da/(da-db);clipped.push(add(a,mul(sub(b,a),t)));}
    }
    polygon=clipped;
   }
   for(const point of polygon)low=Math.min(low,point.y);
  }
 }
 return low;
}
function chairStand(p:number,single=false){
 const a=cycle(p),pre=smooth(Math.min(1,a/.25)),rise=smooth(Math.max(0,(a-.25)/.75)),lean=(.18+.60*pre)*(1-rise),hipZ=single?.020*pre+.205*rise:.43*rise,angle=1.58-.95*rise;
 const place=(height:number)=>{const pose=accessoryPose(body(v(single?-.159-.021*pre:0,height,hipZ),v(0,Math.cos(lean),Math.sin(lean)),[v(-.17,.07,single?.225:.43),v(single?-.05:.17,.07,single?.225:.43)]));for(const[side]of SIDES)foot(pose,side,pose.joints[`${side}Ankle`]);if(single){const d=unit(v(.10,-Math.cos(angle),Math.sin(angle)));pose.joints.rightKnee=add(pose.joints.rightHip,mul(d,BODY.thigh));foot(pose,'right',add(pose.joints.rightKnee,mul(d,BODY.shin)),v(0,Math.sin(.60),Math.cos(.60)),v(0,Math.cos(.60),-Math.sin(.60)));}return pose;};
 let height=(single?.632576:.634383)+.0047*pre;
 // During weight transfer the actual cloth rests on the fixed, finite seat.
 if(a<=.25)for(let i=0;i<(single?20:10);i++){const low=seatFloor(place(height),single);height+=((single?.522:.4802)-low)*.8;}
 else height=(single?.6438456337:.6154361697298647)+(.925-(single?.6438456337:.6154361697298647))*rise;
 const pose=place(height);pose.apparatus={...chair,rods:[...chair.rods!,...[-1,1].map(sign=>rod('chair-back-post-'+sign,v(sign*.20,.48,-.29),v(sign*.20,.83,-.39),.018))],pads:[pad(single?'seat-base':'seat',v(0,.48,-.11),Z,.42,.48,Y,undefined,.065),...(single?[pad('seat',v(.025,.522,-.095),Z,.390,.398,Y,undefined,.042)]:[]),pad('chair-back',v(0,.83,-.36),Y,.60,.48,Z,undefined,.035)]};forwardArms(pose);pose.camera={yaw:62,pitch:13,viewBox:'0 15 345 350'};return pose;
}
export const chairSitToStandStudy=study('chair-sit-to-stand','Chair Sit-to-stand','椅子坐站','从稳固椅子上起身：双脚踩地，胸廓略向前移，伸髋伸膝站起，再控制坐回椅面。',p=>chairStand(p),stages('坐在椅面、双脚踩稳','前倾移重心并起身','完全站起'),4600);
export const lateralStepDownStudy=study('lateral-step-down','Lateral Step-down','侧向下台阶','左脚站在低台边缘，右脚悬在台外；支撑腿屈膝，让右脚轻触地面，再单腿站起。',p=>{
 const a=cycle(p),pose=accessoryPose(body(v(-.208,1.13-.24*a,-.07*a),unit(v(0,1,.13*a)),[v(-.18,.31,0),v(.125,.31-.24*a,.02)]));for(const[side]of SIDES)foot(pose,side,pose.joints[`${side}Ankle`]);pose.boxes=[{id:'step',center:v(-.18,0,.05),width:.40,depth:.48,height:.24}];forwardArms(pose);pose.camera={yaw:39,pitch:15,viewBox:'40 10 280 345'};return pose;
},stages('左脚台上、右脚悬空','支撑腿屈膝下移','右脚轻触地面'),4100);
export const singleLegChairSitToStandStudy=study('single-leg-chair-sit-to-stand','Single-leg Chair Sit-to-stand','单腿椅子坐站','左脚踩地，右腿在身前抬起；用左腿从椅子站起，再保持右脚离地缓慢坐回。',p=>chairStand(p,true),stages('坐稳、右脚抬起','左腿承重起身','单腿站稳'),4800);
export const standingFoundationStudies=[bodyweightSplitSquatStudy,chairSitToStandStudy,lateralStepDownStudy,singleLegChairSitToStandStudy] as const;
