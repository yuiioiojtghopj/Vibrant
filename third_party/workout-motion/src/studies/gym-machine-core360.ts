import { add, bendJoint, mul, sub, v } from './rig.js';
import { cycle, SIDES, stages, study, X, Y } from './expansion-common.js';
import { grip, rod, roller } from './machine-common.js';
import { applyTorsoCurve, torsoSurfaceLocal } from './torso-curve.js';
import { fixedGrip360, seated360 } from './gym360-common.js';

/** A fixed pelvis and seat distinguish trunk flexion from a whole-body bow. */
export const machineAbdominalCrunchStudy=study('machine-abdominal-crunch','Machine Abdominal Crunch','器械卷腹','坐稳、双脚踩地，胸前滚垫与双手把手保持贴合；卷起胸廓带动活动臂向前下方，骨盆和座垫保持固定，再受控展开。',phase=>{
 const a=cycle(phase),p=seated360(0,.64,false);applyTorsoCurve(p,{pelvisUp:Y,flexion:.06+.68*a});
 const contact=torsoSurfaceLocal(p,.72,0),center=add(contact.point,mul(contact.normal,.072)),rods=[...p.apparatus!.rods!],rollers=[roller('chest-roller',center,.34,.072)],weights=[];
 for(const[side,sign]of SIDES){const pivot=v(sign*.57,.64,-.12),end=v(pivot.x,center.y,center.z),joint=bendJoint(pivot,end,.34,.34,v(0,1,-1)),handle=add(center,v(sign*.32,.10,.115));
  grip(p,side,handle,X,v(sign,.4,-.5));fixedGrip360(p,side,X);
  rods.push(rod(side+'-column',v(pivot.x,.03,pivot.z),pivot,.025),rod(side+'-drive',pivot,joint,.023),rod(side+'-link',joint,end,.023),rod(side+'-roller-shaft',end,v(sign*.17,center.y,center.z),.018),rod(side+'-handle-post',v(handle.x+sign*.10,center.y,center.z),add(handle,v(sign*.10,0,0)),.018),rod(side+'-handle',add(handle,v(-sign*.065,0,0)),add(handle,v(sign*.10,0,0)),.014));
  const delta=sub(joint,pivot),load=add(pivot,mul(v(0,delta.z,-delta.y),.90));rods.push(rod(side+'-load-arm',pivot,load,.024),rod(side+'-load-pin',load,add(load,v(sign*.29,0,0)),.022));weights.push({id:side+'-load',center:add(load,v(sign*.17,0,0)),axis:X,halfLength:.035,plateRadius:.14});rollers.push(roller(side+'-pivot',pivot,.05,.045),roller(side+'-link-joint',joint,.05,.035));
 }
 p.apparatus={...p.apparatus,rods,rollers};p.dumbbells=weights;p.camera={yaw:60,pitch:14,viewBox:'-65 35 490 335'};return p;
},stages('坐稳、胸贴滚垫','胸廓向前下方卷起','收紧后控制展开'),4300);
export const seatedBackExtensionMachineStudy=study('seated-back-extension-machine','Seated Back Extension Machine','坐姿器械背伸展','坐稳并固定骨盆，双手轻握体侧把手；从髋部前屈姿态向后伸展，使上背推动滚垫，回到直立附近后受控前倾，避免腰部过度后仰。',phase=>{
 const a=cycle(phase),lean=.44-.50*a,up=v(0,Math.cos(lean),Math.sin(lean)),front=v(0,-Math.sin(lean),Math.cos(lean)),p=seated360(0,.64,false);applyTorsoCurve(p,{pelvisUp:up,flexion:0});
 const center=add(add(v(0,.64,0),mul(up,.49*.78)),mul(front,-.195)),rods=[...p.apparatus!.rods!],rollers=[roller('back-roller',center,.34,.070)],weights=[];
 for(const[side,sign]of SIDES){const pivot=v(sign*.57,.64,0),end=v(pivot.x,center.y,center.z),load=add(pivot,mul(sub(pivot,end),.70)),handle=v(sign*.34,.77,.23);
  grip(p,side,handle,X,v(sign,-.4,-.3));fixedGrip360(p,side,X);
  rods.push(rod(side+'-column-foot',v(sign*.43,.03,-.40),v(sign*.43,.03,0),.025),rod(side+'-pivot-post',v(sign*.43,.03,0),v(sign*.43,pivot.y,0),.025),rod(side+'-pivot-axle',v(sign*.43,pivot.y,0),pivot,.022),rod(side+'-lever',pivot,end,.024),rod(side+'-roller-shaft',end,v(sign*.17,center.y,center.z),.018),rod(side+'-load-arm',pivot,load,.024),rod(side+'-load-pin',load,add(load,v(sign*.29,0,0)),.022),rod(side+'-handle-post',v(sign*.44,.03,.23),v(sign*.44,.77,.23),.023),rod(side+'-handle',add(handle,v(-sign*.065,0,0)),v(sign*.44,.77,.23),.014));
  rollers.push(roller(side+'-pivot',pivot,.05,.045));weights.push({id:side+'-load',center:add(load,v(sign*.17,0,0)),axis:X,halfLength:.035,plateRadius:.14});
 }
 p.apparatus={...p.apparatus,rods,rollers};p.dumbbells=weights;p.camera={yaw:112,pitch:15,viewBox:'-70 35 500 335'};return p;
},stages('坐稳、从髋向前屈','上背推动滚垫向后','回到直立附近'),4400);
export const coreMachine360Studies=[machineAbdominalCrunchStudy,seatedBackExtensionMachineStudy] as const;
