import { add,blend,BODY,cross,dot,length,mul,sub,unit,v } from './rig.js';
import type { StudyPose,Vec3 } from './rig.js';
import { dumbbell,SIDES,X,Z } from './expansion-common.js';
import { fixedGrip360 } from './gym360-common.js';
import { grip,rod,roller } from './machine-common.js';
import { entry } from './catalog500-entry.js';
import type {Category,Mark} from './catalog500-entry.js';
export const mid=(p:StudyPose,part:'Hip'|'Shoulder'|'Ankle')=>blend(p.joints[`left${part}`],p.joints[`right${part}`],.5);
export function grasp(p:StudyPose,side:'left'|'right',center:Vec3,axis:Vec3,pole:Vec3){
 grip(p,side,center,axis,pole);return fixedGrip360(p,side,axis);
}
export function barAt(p:StudyPose,center:Vec3,width:number,radius=.18,pole=v(.8,-.1,-1)){
 for(const[side,s]of SIDES)grasp(p,side,add(center,v(s*width,0,0)),X,v(s*pole.x,pole.y,pole.z));
 p.bar={center,halfLength:Math.max(.9,width+.26),plateRadius:radius,support:'hands',grip:'pronated',depthPolicy:'physical'};
 p.grips={left:p.handholds!.left!.center,right:p.handholds!.right!.center};return p;
}
export function dbAt(p:StudyPose,side:'left'|'right',center:Vec3,axis=Z,pole=v(0,0,-1),radius=.075){
 grasp(p,side,center,axis,pole);p.dumbbells=[...(p.dumbbells??[]),dumbbell(side,center,axis,radius)];p.localOcclusion={...p.localOcclusion,handheld:true};
}
/** Choose the forward solution on the knee circle, aligned over a forward-facing shoe. */
export function trackKnee(p:StudyPose,side:'left'|'right',toeDirection=Z,alignment?:number){
 const hip=p.joints[`${side}Hip`],ankle=p.joints[`${side}Ankle`],line=sub(ankle,hip),d=length(line),u=unit(line);
 const along=(BODY.thigh**2-BODY.shin**2+d*d)/(2*d),center=add(hip,mul(u,along));
 const radius=Math.sqrt(Math.max(0,BODY.thigh**2-along**2));
 const sideAxis=unit(v(toeDirection.z,0,-toeDirection.x));
 const lateral=unit(sub(sideAxis,mul(u,dot(u,sideAxis)))),forward=unit(cross(u,sideAxis));
 const wanted=dot(sub(ankle,center),sideAxis)/dot(lateral,sideAxis);
 let dx=Math.max(-radius,Math.min(radius,wanted));
 if(alignment!==undefined&&radius>1e-8){
  // Near full extension a requested lateral offset can leave the reachable
  // circle. Keep some forward bend through that transition.
  const u=wanted/radius,abs=Math.abs(u),ratio=abs<=.52?u:Math.sign(u)*(.52+.40*Math.tanh((abs-.52)/.40));
  const previous=sub(p.joints[`${side}Knee`],center);
  const angle=Math.atan2(dot(previous,lateral),dot(previous,forward));
  dx=radius*Math.sin(angle+(Math.asin(ratio)-angle)*alignment);
 }
 p.joints[`${side}Knee`]=add(center,add(mul(lateral,dx),mul(forward,Math.sqrt(Math.max(0,radius*radius-dx*dx)))));
}
export function restPins(p:StudyPose,y:number,lowZ:number,highZ:number){
 p.apparatus={...p.apparatus,rods:[...p.apparatus?.rods??[],...SIDES.flatMap(([side,s])=>[
  rod(side+'-safety',v(s*.52,y,lowZ),v(s*.52,y,highZ),.018),
  ...[lowZ,highZ].map((z,i)=>rod(side+'-upright-'+i,v(s*.52,.03,z),v(s*.52,y+.18,z),.021)),
  rod(side+'-base',v(s*.52,.025,lowZ-.10),v(s*.52,.025,highZ+.10),.025)
 ])]};return p;
}
export function landmineLoad(p:StudyPose,angle:number,heading:number){
 const pivot=v(0,.07,1.76),axis=v(Math.cos(angle)*Math.sin(heading),Math.sin(angle),-Math.cos(angle)*Math.cos(heading)),tip=add(pivot,mul(axis,1.71));
 p.apparatus={rods:[rod('base',v(-.22,.025,1.76),v(.22,.025,1.76),.025),rod('post',v(0,.025,1.76),pivot,.023),rod('shaft',pivot,tip,.014),rod('sleeve',add(pivot,mul(axis,1.40)),tip,.025)],rollers:[roller('hinge',pivot,.10,.045,X)]};
 p.dumbbells=[{id:'disc',center:add(pivot,mul(axis,1.38)),axis,halfLength:.03,plateRadius:.16}];
 for(const[side,s]of SIDES){
  const at=add(tip,mul(axis,s*.046-.081));grasp(p,side,at,axis,v(s,-.8,.15));
 }p.camera={yaw:58,pitch:12,viewBox:'-110 -25 560 395'};return p;
}
export function repetition(category:Category,id:string,name:string,zh:string,guide:string,en:string,seconds:number,pose:(phase:number)=>StudyPose,bottom:[string,string],peak:[string,string],marks?:Mark[]){
 return entry(category,id,name,zh,guide,en,seconds,pose,marks??[[0,...bottom],[.22,'动作中段','Mid-repetition'],[.44,...peak],[.72,'受控返回','Controlled return']]);
}
export const toward=(a:Vec3,b:Vec3,d:number)=>add(a,mul(unit(sub(b,a)),d));
