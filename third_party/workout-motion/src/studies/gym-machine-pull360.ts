import { add, BODY, cross, mul, unit, v } from './rig.js';
import { cycle, SIDES, stages, study, X } from './expansion-common.js';
import { grip, pad, rod, roller } from './machine-common.js';
import { fixedGrip360, seated360 } from './gym360-common.js';

/** Shoulder-axis lever, elbow pads and opposing load arms rotate as rigid assemblies. */
export const machinePulloverStudy=study('machine-pullover','Machine Pullover','器械上拉','背臀贴垫、双脚踩地，肘部贴住活动垫并保持屈肘；用肩部下拉把手，从头上方沿圆弧拉到身前，再控制回程。',phase=>{
 const a=cycle(phase),angle=2.65-2.40*a,p=seated360(-.12),j=p.joints,rods=[...p.apparatus!.rods!],pads=[...p.apparatus!.pads!],rollers=[];const weights=[];
 for(const [side,sign] of SIDES){
  const shoulder=j[`${side}Shoulder`],upper=unit(v(sign*.20,-Math.cos(angle),Math.sin(angle))),normal=v(0,Math.sin(angle),Math.cos(angle)),lower=normal;
  j[`${side}Elbow`]=add(shoulder,mul(upper,BODY.upperArm));j[`${side}Wrist`]=add(j[`${side}Elbow`],mul(lower,BODY.forearm));
  const hand=fixedGrip360(p,side,X),contact=add(add(shoulder,mul(upper,.245)),mul(normal,-.0664)),across=unit(cross(upper,normal));
  pads.push({...pad(side+'-elbow-pad',contact,upper,.15,.085,normal,across,.045),armSupport:true});
  const pivot=v(sign*.57,shoulder.y,shoulder.z),support=v(pivot.x,contact.y,contact.z),load=add(pivot,v(0,.43*Math.cos(angle),-.43*Math.sin(angle)));
  rods.push(rod(side+'-frame',v(sign*.43,.03,-.30),v(sign*.43,pivot.y,-.30),.025),rod(side+'-pivot-brace',v(sign*.43,pivot.y,-.30),v(sign*.43,pivot.y,pivot.z),.025),rod(side+'-column-foot',v(sign*.43,.03,-.40),v(sign*.43,.03,-.30),.025),rod(side+'-pivot-axle',v(sign*.43,pivot.y,pivot.z),pivot,.023),rod(side+'-input-lever',pivot,support,.024),rod(side+'-pad-mount',support,add(contact,mul(normal,-.045)),.018),rod(side+'-grip-link',support,v(pivot.x,hand.center.y,hand.center.z),.018),rod(side+'-grip',v(pivot.x,hand.center.y,hand.center.z),add(hand.center,v(-sign*.065,0,0)),.014),rod(side+'-load-arm',pivot,load,.025),rod(side+'-sleeve',load,add(load,v(sign*.30,0,0)),.022));
  rollers.push(roller(side+'-pivot',pivot,.06,.055));weights.push({id:side+'-load',center:add(load,v(sign*.17,0,0)),axis:X,halfLength:.035,plateRadius:.17});
 }
 p.apparatus={pads,rods,rollers};p.dumbbells=weights;p.camera={yaw:55,pitch:12,viewBox:'-65 -5 490 390'};return p;
},stages('肘垫上举、头上握柄','屈肘保持、肩部下拉','手柄到身前低位'),4100);
/** A chest-supported diagonal pull, with the hands travelling down and back from above. */
export const machineHighRowStudy=study('machine-high-row','Machine High Row','器械高位划船','胸部固定贴垫，从斜上方伸臂位置将把手拉向下肋；肘向下后方移动，躯干保持稳定，再沿器械弧线回程。',phase=>{
 const a=cycle(phase),p=seated360(.12,.64,false),up=v(0,Math.cos(.12),Math.sin(.12)),front=v(0,-Math.sin(.12),Math.cos(.12)),hips=v(0,.64,0),chest=add(add(hips,mul(up,.32)),mul(front,.1252)),py=1.4271698113,radius=Math.hypot(1.50-py,.59),angle=Math.atan2(1.50-py,.59)+(Math.atan2(.97-py,.38)-Math.atan2(1.50-py,.59))*a;
 const pads=[...p.apparatus!.pads!,pad('chest',chest,up,.40,.30,mul(front,-1),X,.055)],rods=[...p.apparatus!.rods!,rod('chest-post',v(0,.03,.42),add(chest,mul(front,.055)),.025)],rollers=[],weights=[];
 for(const [side,sign] of SIDES){const pivot=v(sign*.60,py,-.10),end=add(pivot,v(0,radius*Math.sin(angle),radius*Math.cos(angle))),center=v(sign*.34,end.y,end.z);
  grip(p,side,center,X,v(sign*.55,-.4,-.8));fixedGrip360(p,side,X);
  const load=add(pivot,v(0,-.40*Math.sin(angle),-.40*Math.cos(angle)));
  rods.push(rod(side+'-column',v(sign*.43,.03,-.30),v(sign*.43,py,-.30),.025),rod(side+'-pivot-brace',v(sign*.43,py,-.30),v(sign*.43,py,pivot.z),.025),rod(side+'-column-foot',v(sign*.43,.03,-.40),v(sign*.43,.03,-.30),.025),rod(side+'-pivot-axle',v(sign*.43,py,pivot.z),pivot,.023),rod(side+'-lever',pivot,end,.024),rod(side+'-handle',end,add(center,v(-sign*.065,0,0)),.014),rod(side+'-load-arm',pivot,load,.024),rod(side+'-load-sleeve',load,add(load,v(sign*.28,0,0)),.022));rollers.push(roller(side+'-pivot',pivot,.055,.05));weights.push({id:side+'-load',center:add(load,v(sign*.16,0,0)),axis:X,halfLength:.035,plateRadius:.17});
 }
 p.apparatus={pads,rods,rollers};p.dumbbells=weights;p.camera={yaw:58,pitch:14,viewBox:'-70 -15 500 395'};return p;
},stages('胸贴垫、斜上方伸臂','屈肘向下后方拉','把手靠近下肋'),4100);
export const pullMachine360Studies=[machinePulloverStudy,machineHighRowStudy] as const;
