import { add, BODY, mul, v } from './rig.js';
import { cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { grip, pad, rod, roller } from './machine-common.js';
import { openHand } from './mobility-common.js';
import { fixedGrip360, seated360 } from './gym360-common.js';

export const machineLateralRaiseStudy=study('machine-lateral-raise','Machine Lateral Raise','器械侧平举','坐稳贴背，肘部贴住两侧活动垫；保持屈肘，将上臂向外抬至接近肩高，再沿转轴控制下降，肩部不耸起。',phase=>{
 const a=cycle(phase),angle=.15+1.30*a,p=seated360(-.06),j=p.joints,rods=[...p.apparatus!.rods!],pads=[...p.apparatus!.pads!],rollers=[],weights=[];
 for(const [side,sign] of SIDES){const shoulder=j[`${side}Shoulder`],upper=v(sign*Math.sin(angle),-Math.cos(angle),0),out=v(sign*Math.cos(angle),Math.sin(angle),0),elbow=add(shoulder,mul(upper,BODY.upperArm));j[`${side}Elbow`]=elbow;j[`${side}Wrist`]=add(elbow,v(0,0,BODY.forearm));openHand(p,side,Z,Y);
  const contact=add(add(shoulder,mul(upper,.25)),mul(out,.0656));pads.push({...pad(side+'-arm-pad',contact,upper,.15,.17,mul(out,-1),Z,.05),armSupport:true});
  const pivot=v(shoulder.x,shoulder.y,-.40),end=v(contact.x,contact.y,-.40),load=add(pivot,mul(upper,.48));
  rods.push(rod(side+'-frame',v(sign*.48,.03,-.80),v(sign*.48,pivot.y,-.80),.025),rod(side+'-frame-foot',v(sign*.48,.03,-.80),v(sign*.48,.03,-.40),.026),rod(side+'-axle-brace',v(sign*.48,pivot.y,-.80),v(pivot.x,pivot.y,-.80),.022),rod(side+'-pivot-axle',v(pivot.x,pivot.y,-.80),pivot,.022),rod(side+'-lever',pivot,end,.024),rod(side+'-pad-mount',end,add(contact,mul(out,.05)),.02),rod(side+'-load-lever',pivot,load,.024),rod(side+'-load-sleeve',load,add(load,v(0,0,-.28)),.022));rollers.push(roller(side+'-pivot',pivot,.07,.05,Z));weights.push({id:side+'-load',center:add(load,v(0,0,-.16)),axis:Z,halfLength:.035,plateRadius:.15});
 }
 p.apparatus={pads,rods,rollers};p.dumbbells=weights;p.camera={yaw:32,pitch:13,viewBox:'-60 25 480 350'};return p;
},stages('坐稳、肘部贴垫','上臂向两侧抬起','肘接近肩高'),3900);

export const seatedDipMachineStudy=study('seated-dip-machine','Seated Dip Machine','坐姿器械下压','背臀固定在座垫，双手握体侧把手，保持肘靠近躯干并向下推；接近伸肘后控制回到屈肘位置，身体不随负重升降。',phase=>{
 const a=cycle(phase),p=seated360(-.08),py=(.95**2-.528**2+.54**2-.52**2)/(2*(.95-.528)),r=Math.hypot(.95-py,.54),angle=Math.atan2(.95-py,.54)+(Math.atan2(.528-py,.52)-Math.atan2(.95-py,.54))*a,rods=[...p.apparatus!.rods!],rollers=[],weights=[];
 for(const [side,sign] of SIDES){const pivot=v(sign*.61,py,-.40),end=add(pivot,v(0,r*Math.sin(angle),r*Math.cos(angle))),center=v(sign*.34,end.y,end.z);
  grip(p,side,center,X,v(sign*.80,0,-1));fixedGrip360(p,side,X);
  const load=add(pivot,v(0,-.43*Math.sin(angle),-.43*Math.cos(angle)));
  rods.push(rod(side+'-frame',v(pivot.x,.03,-.40),pivot,.025),rod(side+'-lever',pivot,end,.024),rod(side+'-handle',end,add(center,v(-sign*.065,0,0)),.014),rod(side+'-load-lever',pivot,load,.024),rod(side+'-sleeve',load,add(load,v(sign*.27,0,0)),.022));rollers.push(roller(side+'-pivot',pivot,.06,.05));weights.push({id:side+'-load',center:add(load,v(sign*.16,0,0)),axis:X,halfLength:.035,plateRadius:.17});
 }
 p.apparatus={...p.apparatus,rods:rods.map(r=>r.id==='rear-foot'?{...r,a:v(-.61,.03,-.40),b:v(.61,.03,-.40)}:r),rollers};p.dumbbells=weights;p.camera={yaw:49,pitch:14,viewBox:'-55 40 470 330'};return p;
},stages('背贴垫、体侧屈肘握柄','向下推起负重','肘接近伸直'),3900);
export const pushMachine360Studies=[machineLateralRaiseStudy,seatedDipMachineStudy] as const;
