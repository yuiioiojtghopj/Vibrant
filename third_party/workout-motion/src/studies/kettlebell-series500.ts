import {add,blend,dot,length,mul,sub,unit,v} from './rig.js';
import type {StudyPose,Vec3} from './rig.js';
import {cycle,SIDES,X,Y,Z} from './expansion-common.js';
import {legTo,supportHand} from './bodyweight-common.js';
import {idleArm} from './cable-common.js';
import {supineCore} from './core-common.js';
import {rotateAbout,torsoFrameAt,torsoPlaneDistance,TORSO_SECTIONS} from './torso-curve.js';
import {garmentGeometry} from './shorts.js';
import type {GarmentRing} from './shorts.js';
import {bellAtGrip,kettlebellHandle} from './kettlebell-geometry.js';
import {grasp,repetition} from './strength500-tools.js';
import {stance500} from './power-ball500.js';
import {twoHandKettlebellSwingStudy,singleArmKettlebellCleanStudy,singleArmKettlebellStrictPressStudy,rackWalkFrame} from './kettlebells.js';
import {frac,norm,smooth} from './plyometric-common.js';

type Side='left'|'right';
function bell(p:StudyPose,side:Side,point:Vec3,down:Vec3,seed:Vec3,pole:Vec3,wide=false){
 const axis=unit(sub(seed,mul(unit(down),dot(unit(down),seed))));
 grasp(p,side,point,axis,pole);
 const shape=bellAtGrip(side,point,axis,down,wide);
 p.kettlebells=[...p.kettlebells??[],shape];return shape;
}
function swing(t:number,exchange:boolean){
 const q=norm(t)*(exchange?2:1),swingPhase=q%1,p=twoHandKettlebellSwingStudy.pose(swingPhase),load=p.kettlebells![0];
 const source=add(load.center,mul(load.up,load.handleRise)),incoming:Side=q<1?'right':'left',f=exchange?smooth(frac(swingPhase,.38,.48)):0;
 const sign=incoming==='right'?1:-1,point=add(add(source,v(sign*.018*(1-2*f),0,0)),mul(load.up,.042)),down=mul(load.up,-1);
 delete p.handholds;delete p.kettlebells;
 const h=twoHandKettlebellSwingStudy.pose(swingPhase).joints,elbowPole=(name:Side)=>unit(sub(h[`${name}Elbow`],h[`${name}Shoulder`]));
 p.kettlebells=[bellAtGrip('swing',point,X,down,exchange)];
 for(const[side,s]of SIDES){
  const on=side===incoming?1-smooth(frac(swingPhase,.48,.68)):smooth(frac(swingPhase,.16,.38));
  if(!exchange&&side!=='right'){idleArm(p,side);continue;}
  const sh=p.joints[`${side}Shoulder`],rest=add(sh,v(s*.14,-.54,-.01)),held=add(point,v(exchange?s*.044:0,0,0));
  const target=blend(rest,held,exchange?on:1);
  if(exchange)target.y+=.055*Math.sin(Math.PI*on)**2;grasp(p,side,target,X,elbowPole(side));
 }
 if(exchange)wrapBell(p);
 return p;
}
function wrapBell(p:StudyPose){
 const b=p.kettlebells![0],handle=kettlebellHandle(b),middle=add(b.center,mul(b.up,b.handleRise)),half=b.handleHalfWidth-.026;
 p.kettlebells=[{...b,splitHandle:true}];
 for(const [side]of SIDES){
  const hold=p.handholds![side]!,wrist=p.joints[`${side}Wrist`],offset=sub(hold.center,middle);
  const axial=dot(offset,b.axis),radial=sub(offset,mul(b.axis,axial));
  const distance=Math.hypot(length(radial),Math.max(0,Math.abs(axial)+.040-half));
  const back=sub(wrist,hold.center),outward=unit(sub(back,mul(b.axis,dot(back,b.axis))));
  (p.wraps??={})[side]={center:hold.center,axis:b.axis,outward,handle,radius:b.handleRadius,curl:1-smooth(frac(distance,.001,.055))};
 }
}
function doubleRack(t:number){
 const a=cycle(t),p=stance500(.897-.34*a,-.17*a,.07+.20*a),reference=rackWalkFrame(0,false);
 for(const[side,s]of SIDES){
  const source=reference.handholds![side]!,base=reference.kettlebells!.find(x=>x.id===side)!,sh=p.joints[`${side}Shoulder`],center=add(sh,sub(source.center,reference.joints[`${side}Shoulder`]));
  grasp(p,side,center,source.axis,v(s*.1,-1,.3));Object.assign(p.handholds![side]!,{palmNormal:source.palmNormal,thumb:source.thumb});
  p.kettlebells=[...p.kettlebells??[],{...base,center:add(center,sub(base.center,source.center))}];
 }
 return p;
}
function inverted(t:number,walking:boolean){
 const p=walking?rackWalkFrame(t,false):singleArmKettlebellStrictPressStudy.pose(t),h=p.handholds!.right!;
 const axis=unit(v(.15,0,1));delete p.kettlebells;delete p.handholds;
 bell(p,'right',h.center,Y,axis,v(.85,-.58,-.28));idleArm(p,'left');return p;
}
function armBar(t:number){
 const a=cycle(t),p=supineCore(),angle=1.08*a,pivot=p.joints.leftHip;
 const rot=(q:Vec3)=>add(add(pivot,rotateAbout(sub(q,pivot),Z,angle)),v(0,.0433*a,0));
 for(const k of ['leftHip','rightHip','leftShoulder','rightShoulder','head','neck'] as const)p.joints[k]=rot(p.joints[k]);
 delete p.torsoCurve;
 legTo(p,'left',v(-.14,.072,.95),Y);legTo(p,'right',v(.20-.29*a,.07,.64+.10*a),Y);
 const frame=torsoFrameAt(p,1),shoulder=add(p.joints.leftShoulder,mul(frame.up,-.012));
 const shoulderFloor=shoulder.y-Math.hypot(frame.side.y*.078,frame.up.y*.055,frame.front.y*.065);
 const floor=(ring:GarmentRing)=>ring.center.y-Math.hypot(ring.side.y*ring.rx,ring.front.y*ring.rz);
 const bodyFloor=Math.min(shoulderFloor,...TORSO_SECTIONS.map(([t])=>torsoPlaneDistance(p,t,Y)),...garmentGeometry(p).pelvis.map(floor));
 // The anchored legs change the shape of the shorts as the support rolls
 // from the back onto the shoulder and hip.
 let shift=.0008-bodyFloor,accumulated=0;
 for(let i=0;i<6;i++){
  for(const k of ['leftHip','rightHip','leftShoulder','rightShoulder','head','neck'] as const)p.joints[k].y+=shift;
  accumulated+=shift;
  for(const [side]of SIDES){const f=p.footFrames![side]!;legTo(p,side,p.joints[`${side}Ankle`],Y,f.forward,f.normal);}
  const sleeveFloor=Math.min(...garmentGeometry(p).legs.flatMap(leg=>leg.rings.map(floor)));
  shift=.0008-Math.min(bodyFloor+accumulated,sleeveFloor);
  if(Math.abs(shift)<.000001)break;
 }
 const low=p.joints.leftShoulder;supportHand(p,'left',add(low,v(-.14,-low.y,-.51)),v(-.4,.1,-.85),v(0,0,-1));
 const sh=p.joints.rightShoulder;bell(p,'right',add(sh,v(.015,.636,.02)),unit(v(.78,-.58,.22)),Z,v(.4,.8,-.32));
 p.camera={yaw:53,pitch:19,viewBox:'-62 80 475 279'};return p;
}
function relay(p:StudyPose,point:Vec3,t:number,swap:number,eight:boolean,axis:Vec3,poles:[Vec3,Vec3]){
 const phase=norm(t),distance=Math.min(Math.abs(phase-swap),Math.abs(phase-(swap+.5)),Math.abs(phase+.5-swap),Math.abs(phase-1-swap));
 const right=norm(phase-swap)<.5,active:Side=right?'right':'left',other:Side=right?'left':'right',s=right?1:-1;
 const shoulder=p.joints[`${other}Shoulder`],rest=add(shoulder,v(-s*.13,-.52,.10));
 const pass=smooth(frac(distance,0,.12)),wide=(eight?.038:.047)*Math.cos(eight?0:2*Math.PI*phase);
 const activeAt=add(point,mul(axis,s*wide)),otherAt=add(point,mul(axis,-s*wide));
 grasp(p,active,activeAt,axis,poles[right?1:0]);
 const slot=sub(otherAt,activeAt),toRest=sub(rest,activeAt);
 const direction=length(slot)>.0001?unit(add(blend(unit(slot),unit(toRest),pass),mul(v(-s*.20,.30,0),Math.sin(Math.PI*pass)))):unit(toRest);
 const reach=length(slot)*(1-pass)+length(toRest)*pass;
 const free=add(activeAt,mul(direction,reach));free.y+=(eight?.018:.065)*Math.sin(Math.PI*pass)**2;
 grasp(p,other,free,axis,poles[right?0:1]);
 p.kettlebells=[bellAtGrip('passing-bell',point,axis,v(0,-1,0),true)];return p;
}
function aroundBody(t:number,eight:boolean){
 const q=norm(t),angle=2*Math.PI*q,hipY=eight?.66:.89,lean=eight?1.08:.04;
 const p=stance500(hipY,eight?-.20:0,lean,[v(eight?-.30:-.17,.07,0),v(eight?.30:.17,.07,0)]);
 if(eight)for(const[side,s]of SIDES)legTo(p,side,p.joints[`${side}Ankle`],v(s*.65,0,1));
 const point=eight?v(Math.sign(Math.sin(angle))*.27*(1-Math.cos(2*angle)),.48+.026*Math.cos(2*angle),.16+.39*Math.sin(2*angle)):v(.385*Math.sin(angle),.965,.300*Math.cos(angle));
 const tangent=eight?unit(v(Math.sign(Math.sin(angle))*.54*Math.sin(2*angle),0,.78*Math.cos(2*angle))):unit(v(Math.cos(angle),0,-Math.sin(angle)));
 relay(p,point,q,0,eight,tangent,[v(-.8,-.52,-.32),v(.8,-.52,-.32)]);
 if(eight)p.kettlebells=p.kettlebells!.map(b=>({...b,radius:.083,handleHalfWidth:.114}));
 wrapBell(p);return p;
}
function cleanPair(t:number){
 const p=singleArmKettlebellCleanStudy.pose(t),h=p.handholds!.right!,base=p.kettlebells![0];
 const smallCenter=add(base.center,mul(base.up,.020)),dx=.086-smallCenter.x;
 const adjust=v((dx+Math.hypot(dx,.003))/2,0,0),pole=sub(p.joints.rightElbow,p.joints.rightShoulder);
 delete p.kettlebells;delete p.handholds;
 for(const[side,sign]of SIDES){
  const mirror=(q:Vec3)=>v(sign*q.x,q.y,q.z),center=mirror(add(h.center,adjust)),axis=mirror(base.axis);
  grasp(p,side,center,axis,mirror(pole));
  p.kettlebells=[...p.kettlebells??[],{...base,id:side,center:mirror(add(smallCenter,adjust)),axis,up:mirror(base.up),radius:.074,handleHalfWidth:.071,handleRise:.145}];
 }
 return p;
}
function tactical(t:number){
 const half=norm(t)*2,q=half%1,flip=half<1?1:-1;
 const step=smooth(frac(q,0,.32))*(1-smooth(frac(q,.65,1))),pass=smooth(frac(q,.36,.59));
 const offset=-.40*step;
 const p=stance500(.88-.27*step,-.12*step+offset,.1+.85*step),f=forefootFrameForLunge(step);
 const back:Side=flip>0?'right':'left',front:Side=flip>0?'left':'right';
 legTo(p,front,v(-flip*.18,.07,0),v(-flip*.3*step,0,1));
 legTo(p,back,v(flip*.18,f.height+.062*Math.sin(Math.PI*step)**2,-.44*step+offset),Z,f.forward,f.normal);
 const point=v(flip*.41*(1-2*pass),.82-.46*step,.16+offset);
 for(const[side,sign]of SIDES){
  const weight=side===back?1-smooth(frac(q,.492,.76)):smooth(frac(q,.11,.46));
  const sh=p.joints[`${side}Shoulder`],grip=v(sign*Math.max(-.060,sign*point.x+.038),point.y,point.z),rest=add(sh,v(sign*.15,-.48,.06));
  const hand=blend(rest,grip,weight);hand.y+=.065*Math.sin(Math.PI*weight)**2;
  grasp(p,side,hand,X,v(sign*.6,-.8,-.22));
 }
 const b=bellAtGrip('transfer',point,X,v(0,-1,0),true);p.kettlebells=[{...b,radius:.083,handleHalfWidth:.114,legDepth:true}];wrapBell(p);return p;
}
function forefootFrameForLunge(a:number){
 const angle=-.82*a,forward=v(0,Math.sin(angle),Math.cos(angle)),normal=v(0,Math.cos(angle),-Math.sin(angle));
 return {forward,normal,height:-.19*forward.y+.07*normal.y};
}
type Row=[string,string,string,string,string,(t:number)=>StudyPose,[string,string],[string,string]];
const rows:Row[]=[
 ['single-arm-kettlebell-swing','Single-arm Kettlebell Swing','单臂壶铃摆荡','右手持铃，以伸髋带动铃摆到胸前，铃下降后屈髋接回。','Drive the bell forward with the hips and guide the backswing using one hand.',t=>swing(t,false),['髋后坐','Load the backswing'],['单臂摆至胸高','Float to chest height']],
 ['double-kettlebell-front-squat','Double Kettlebell Front Squat','双壶铃前架深蹲','两只壶铃分别托在左右前架，维持贴靠屈膝屈髋下蹲、蹬地站起。','Keep a bell in each front rack throughout the squat and stand.',doubleRack,['双前架','Set both racks'],['下蹲到底','Squat to depth']],
 ['kettlebell-hand-to-hand-swing','Hand-to-hand Kettlebell Swing','壶铃交手摆荡','壶铃向前摆到近失重位置时换手，再以另一侧接住后摆。','Pass the handle between hands at the top of each swing and catch the next backswing.',t=>swing(t,true),['右手后摆','Right-hand backswing'],['换手摆荡','Switch hands']],
 ['kettlebell-bottoms-up-press','Bottoms-up Kettlebell Press','壶铃倒持推举','右手握柄，让铃体立在手上方，竖直推高后回到肩侧。','Balance the inverted bell above the handle and press overhead.',t=>inverted(t,false),['倒持准备','Set the inverted bell'],['倒持推高','Press overhead']],
 ['kettlebell-arm-bar','Kettlebell Arm Bar','壶铃侧滚压臂','仰卧将右手壶铃竖直举起，身体缓缓侧滚，保持负重在肩上方。','Lock the bell above the right shoulder and roll the trunk onto the opposite side.',armBar,['仰卧锁定','Lock out supine'],['侧滚保持','Roll under the bell']],
 ['kettlebell-slingshot','Kettlebell Slingshot','壶铃绕腰交手','让壶铃绕腰部走一整圈，在身前和身后交换握持。','Pass the bell around the waist, exchanging hands in front and behind.',t=>aroundBody(t,false),['身前交接','Pass in front'],['绕至身后','Pass behind']],
 ['kettlebell-figure-eight','Kettlebell Figure Eight','壶铃胯下八字绕铃','在髋铰链姿势下让壶铃依次绕过两腿，在腿间交接成八字。','Hinge and thread the bell in a figure eight around the legs, passing the handle in the middle.',t=>aroundBody(t,true),['腿间交接','Pass between the legs'],['绕过另一侧','Circle the other leg']],
 ['double-kettlebell-clean','Double Kettlebell Clean','双壶铃翻铃','双手各握一只壶铃，从后摆伸髋上翻，同时在两个前架接住。','Clean both bells from the backswing into the two front racks.',cleanPair,['双铃后摆','Load both bells'],['双前架接铃','Catch in both racks']],
 ['kettlebell-tactical-lunge','Kettlebell Tactical Lunge','壶铃弓步胯下换手','后撤成弓步，在前腿下方把铃传给另一手，再站起。','Step back into the lunge and pass the bell beneath the front leg before standing up.',tactical,['站直持铃','Stand with the bell'],['低位交接','Pass in the lunge']],
 ['kettlebell-bottoms-up-carry','Bottoms-up Kettlebell Carry','壶铃倒持行走','右手倒持壶铃于肩侧，在交替迈步时保持铃体竖直。','Walk with the inverted bell balanced at shoulder height.',t=>inverted(t,true),['右手倒持','Balance the bell'],['换步前行','Advance the other foot']]
];
export const kettleSeries500=rows.map(([id,en,zh,guide,english,pose,start,peak])=>repetition('kettlebell',id,en,zh,guide,english,4,pose,start,peak,
 id.includes('hand-to-hand')?[[0,'右手后摆','Right-hand backswing'],[.215,'第一次交接','First handoff'],[.50,'左手后摆','Left-hand backswing'],[.715,'第二次交接','Second handoff']]:
 id.endsWith('tactical-lunge')?[[0,'站姿持铃','Stand holding the bell'],[.238,'第一次低位交接','First low handoff'],[.50,'换侧站起','Stand on the opposite side'],[.738,'第二次低位交接','Second low handoff']]:
 (id.endsWith('slingshot')||id.endsWith('eight'))?[[0,'交接','Exchange'],[.25,'绕向一侧','Circle to the side'],[.5,'第二次交接','Exchange again'],[.75,'绕回','Circle back']]:undefined));
