import {add,blend,BODY,cross,dot,length,mul,sub,unit,v} from './rig.js';
import type {StudyPose,Vec3} from './rig.js';
import {arm,cycle,SIDES,X,Y,Z} from './expansion-common.js';
import {forefootFrame,legTo,plankPose,supportHand} from './bodyweight-common.js';
import {rod,roller} from './machine-common.js';
import {farmerFrame} from './carries.js';
import {raiseArm} from './accessory-upper.js';
import {stance500} from './power-ball500.js';
import {grasp,mid,repetition} from './strength500-tools.js';
import {applyTorsoCurve} from './torso-curve.js';
import {cleanChannel} from './clean.js';
import {frac,hermitePoint,norm,smooth} from './plyometric-common.js';

const radius=.103;
function bag(p:StudyPose,c:Vec3,axis:Vec3,up:Vec3,rightSlot=.112,handleHalf=.059){
 const side=unit(axis),top=unit(sub(up,mul(side,dot(up,side)))),front=unit(cross(side,top)),at=(x:number,y:number,z:number)=>add(c,add(mul(side,x),add(mul(top,y),mul(front,z))));
 const rods=[...p.apparatus?.rods??[]],rollers=[...p.apparatus?.rollers??[],roller('sandbag-body',c,.34,radius,side)];
 for(const s of [-1,1]){
  const slot=s<0?-.112:rightSlot;
  rollers.push(roller('end-seam'+s,at(s*.175,0,0),.018,.099,side),roller('end-fold'+s,at(s*.190,0,0),.014,.087,side));
  for(const edge of [-1,1])rods.push(rod('handle-root'+s+'-'+edge,at(slot,0,radius*edge*.73),at(slot,.150,edge*handleHalf),.008));
  rods.push(rod('web-handle'+s,at(slot,.150,-handleHalf),at(slot,.150,handleHalf),.011));
  for(const flank of [-1,1])rods.push(rod('stitched-seam'+s+'-'+flank,at(s*.15,.070,flank*.077),at(s*.015,.070,flank*.077),.003));
 }
 p.apparatus={...p.apparatus,rods,rollers};return {at,top,side,front};
}
function carryPose(t:number){
 const p=farmerFrame(t,false);delete p.dumbbells;delete p.handholds;return p;
}
function hug(p:StudyPose,c:Vec3){
 const b=bag(p,c,X,Y);
 for(const[side,s]of SIDES){
  const n=unit(v(0,-.84,.5425864)),contact=add(b.at(s*.140,0,0),mul(unit(v(0,n.y,n.z)),radius));
  const forward=v(-s,0,0);
  supportHand(p,side,contact,v(s*1.5,-.70,.04),forward,n);
 }
}
function holdHandles(p:StudyPose,c:Vec3,axis=X,up=Y){
 const b=bag(p,c,axis,up);
 for(const[side,s]of SIDES)grasp(p,side,b.at(s*.112,.150,0),b.front,v(s*.70,-.50,-.43));
}
const load=cleanChannel([[0,0],[.07,0],[.32,1],[.53,1],[.77,.40],[.94,0],[1,0]]);
const elbowTurns=[[0,1.065],[.12,1.065],[.28,.955],[.45,.91],[.65,.895],[.84,.85],[.945,.825],[1,.825]] as const;
function shoulderElbowTurn(finish:number){
 const next=elbowTurns.findIndex(([f])=>f>finish);
 if(next<0)return elbowTurns[elbowTurns.length-1][1];
 const [a,u]=elbowTurns[Math.max(0,next-1)],[b,w]=elbowTurns[next];
 return u+(w-u)*frac(finish,a,b);
}
function floorLift(t:number,shoulder:boolean){
 const q=norm(t),lap=shoulder?smooth(frac(q,.035,.30))*(1-smooth(frac(q,.74,.97))):load(q),finish=shoulder?smooth(frac(q,.30,.46))*(1-smooth(frac(q,.53,.74))):0;
 const up=.62*lap+.38*finish,p=stance500(.49+.36*up,-.27+.25*up,1.07-.87*up,[v(-.25,.07,0),v(.25,.07,0)]);
 const midC=v(0,.70340,.190),lift=v(0,.103+.6004*lap,.25-.06*lap+.17*Math.sin(Math.PI*lap));
 const dest=add(stance500(.85,-.02,.20).joints.rightShoulder,v(-.013,.1349,.210));
 const point=finish>0?add(blend(midC,dest,finish),mul(v(.22,.16,.23),Math.sin(Math.PI*finish))):lift;
 const angle=Math.PI/2*Math.max(0,(finish-.15)/.85),ax=v(Math.cos(angle),0,-Math.sin(angle));
 if(shoulder){
  const F=unit(cross(ax,Y)),roll=-1.048*Math.PI*finish,top=add(mul(Y,Math.cos(roll)),mul(F,Math.sin(roll)));
  point.y+=.004*Math.sin(Math.PI*frac(finish,.83,1))**2;
  point.z+=.11*Math.sin(Math.PI*Math.min(1,finish/.56))**2;
  const b=bag(p,point,ax,top,-.030);
  for(const[side,sign]of SIDES){
   const g=b.at(sign<0?-.112:-.030,.150,0),u=unit(sub(g,p.joints[`${side}Shoulder`]));
   const ex=unit(sub(X,mul(u,dot(X,u)))),ez=cross(u,ex),a=2*Math.PI*(side==='left'?.565:shoulderElbowTurn(finish));
   grasp(p,side,g,b.front,add(mul(ex,Math.cos(a)),mul(ez,Math.sin(a))));
   p.handholds![side]!.palmNormal=top;
  }
 }else holdHandles(p,point);
 return p;
}
function bear(t:number,kind:'walk'|'squat'|'hinge'){
 const a=cycle(t),lean=kind==='hinge'?.08+.96*a:.075+.18*a;
 let p:StudyPose;
 if(kind==='walk')p=carryPose(t);
 else if(kind==='squat')p=stance500(.895-.33*a,-.13*a,lean);
 else{
  const hipZ=-.24*a,kneeFlex=(15+5*a)*Math.PI/180;
  const legSpan2=BODY.thigh**2+BODY.shin**2+2*BODY.thigh*BODY.shin*Math.cos(kneeFlex);
  const hipY=.07+Math.sqrt(legSpan2-(.21-BODY.hipHalf)**2-hipZ**2);
  p=stance500(hipY,hipZ,lean);
 }
 const sh=mid(p,'Shoulder'),hips=mid(p,'Hip'),up=unit(sub(sh,hips)),forward=unit(cross(X,up));
 const center=add(add(sh,mul(up,-.185)),mul(forward,.223));hug(p,center);return p;
}
function rotatingLunge(t:number){
 const a=cycle(t),f=forefootFrame(-.81*a),p=stance500(.88-.28*a,-.075*a,.13+.25*a);
 legTo(p,'left',v(-.18,.07,.13),v(-.22,0,1));legTo(p,'right',v(.17,f.height+.07*Math.sin(Math.PI*a),-.07-.36*a),Z,f.forward,f.normal);
 const torso=unit(sub(mid(p,'Shoulder'),mid(p,'Hip')));
 applyTorsoCurve(p,{pelvisUp:torso,flexion:0,twist:-.62*a});
 const center=v(-.355*a,1.00-.38*a,.255+.035*a),angle=.70*a;holdHandles(p,center,v(Math.cos(angle),0,Math.sin(angle)));
 p.camera={yaw:20,pitch:10,viewBox:'-48 -27 450 409'};return p;
}
function drag(t:number){
 const q=norm(t),move=smooth(frac(q,.17,.42))*(1-smooth(frac(q,.66,.90))),x=-.238+.476*move,working: 'left'|'right'=q<.54?'right':'left';
 const p=plankPose(.456),c=v(x,radius,.155),b=bag(p,c,Z,Y,.112,.041),s=working==='right'?1:-1;
 const progress=q<.54?smooth(frac(q,0,.16))*(1-smooth(frac(q,.43,.54))):smooth(frac(q,.54,.65))*(1-smooth(frac(q,.90,1)));
 const support=working==='left'?'right':'left';
 p.apparatus!.rods=p.apparatus!.rods!.map(r=>r.id==='web-handle1'||r.id.startsWith('handle-root1-')?{...r,palmOcclusion:true}:r);
 supportHand(p,support,v(-s*.275,0,.55),v(-s*1.15,.48,-.34));
 const surface=v(s*.275,0,.55),center=b.at(.112,.150,0);
 const sh=p.joints[`${working}Shoulder`];
 supportHand(p,working,surface,v(s*1.15,.48,-.34));
 const plantedWrist=p.joints[`${working}Wrist`],plantedElbow=p.joints[`${working}Elbow`];
 grasp(p,working,center,b.front,v(s*.28,.14,-.7));
 const heldWrist=p.joints[`${working}Wrist`],heldElbow=p.joints[`${working}Elbow`];
 const arc=Math.sin(Math.PI*progress);
 const wrist=add(blend(plantedWrist,heldWrist,progress),v(s*.15*arc,(.035+.20*progress**4)*arc,(.030+.35*progress**4)*arc));
 arm(p.joints,working,wrist,sub(blend(plantedElbow,heldElbow,progress),sh));
 const offset=blend(v(0,-.024,.05),sub(center,heldWrist),progress),wrapCenter=add(wrist,offset);
 const back=sub(heldWrist,center),outward=unit(sub(back,mul(b.front,dot(back,b.front))));
 const curl=smooth(frac(progress,.71,1));
 (p.wraps??={})[working]={center:wrapCenter,axis:mul(b.front,-1),outward,curl,radius:.011,handle:[b.at(.112,0,-radius*.73),b.at(.112,.150,-.041),b.at(.112,.150,.041),b.at(.112,0,radius*.73)],radii:[.008,.011,.008],lift:progress,floorCenter:wrapCenter};
 const supportCenter=p.handContacts![support]!.center;
 p.wraps[support]={center:supportCenter,axis:mul(b.front,-1),outward:Y,curl:0,radius:.011,lift:0,floorCenter:supportCenter};
 if(progress===1)delete p.handContacts![working];
 else{
  delete p.handholds![working];
  p.handContacts![working]={center:wrapCenter,forward:Z,normal:Y};
 }
 p.camera={yaw:32,pitch:24,viewBox:'-45 100 430 256'};return p;
}
function press(t:number){
 const q=norm(t),lift=smooth(frac(q,.06,.34))*(1-smooth(frac(q,.72,.94))),push=smooth(frac(q,.34,.51))*(1-smooth(frac(q,.59,.73)));
 const p=stance500(.48+.40*lift,-.28+.25*lift,1.02-.96*lift,[v(-.22,.07,0),v(.22,.07,0)]);
 const sh=mid(p,'Shoulder'),c=blend(v(0,radius,.245),add(sh,v(0,-.17,.36)),lift);
 c.y+=.949*push;c.z-=.29*push;c.z+=.26*Math.sin(Math.PI*push)+.065*Math.sin(Math.PI*lift);
 // Through the turnover the handle side faces the lifter and ends underneath.
 const angle=lift*(1.62+1.40*push),up=v(0,Math.cos(angle),-Math.sin(angle));
 holdHandles(p,c,X,up);return p;
}
function overBar(t:number){
 const q=norm(t),flight=.09*4.5,release=v(.14,radius+.5*9.81*flight**2,.642),far=add(release,v(-.22,-.5*9.81*flight**2,.085));
 const lift=smooth(frac(q,.04,.35)),throwing=frac(q,.35,.45),pickup=smooth(frac(q,.52,.65));
 const reset=frac(q,.69,.98),around=Math.sin(Math.PI*reset)**2,barZ=.557;
 const y=.49+.31*lift*(1-pickup)+.14*around,z=-.19+.26*lift-.26*reset;
 const p=stance500(y,z,.94-.55*lift*(1-pickup),[v(-.27,.07,.03),v(.15,.07,.03)]);
 const retrieveSide=smooth(frac(q,.49,.64))*(1-smooth(frac(q,.83,.98)));
 const x=-.08-.22*around-.115*retrieveSide;
 for(const k of ['leftShoulder','rightShoulder','leftHip','rightHip','head','neck'] as const)p.joints[k]=add(p.joints[k],v(x,0,0));
 legTo(p,'left',v(-.27,.07,.03),Z);legTo(p,'right',v(.15,.07,.03),Z);
 const start=v(-.08,radius,.32),high=v(.17,.965,.413);
 let c=blend(start,high,lift);c.x=start.x+(high.x-start.x)*smooth(frac(lift,.68,1));c.z+=.145*Math.sin(Math.PI*Math.min(1,lift/.58))**2+.052*Math.sin(Math.PI*frac(q,.12,.25))**2;
 const velocity=v(-.22/flight,0,.085/flight);
 if(q>=.35)c=hermitePoint(high,release,v(0,0,0),velocity,throwing,.10*4.5);
 if(q>=.45){const f=frac(q,.45,.54);c=add(release,v(-.22*f,-.5*9.81*(flight*f)**2,.085*f));}
 if(q>=.69){const flat=smooth(reset);c=blend(far,start,flat);c.x-=.40*around;c.y+=.31*around;c.z+=.10*Math.sin(Math.PI*frac(q,.69,.96))**2;}
 p.apparatus={rods:[rod('crossbar',v(.094,.72,barZ),v(.57,.72,barZ),.018),rod('post',v(.57,.025,barZ),v(.57,.72,barZ),.024),rod('base',v(.57,.025,barZ-.24),v(.57,.025,barZ+.24),.025)]};
 const b=bag(p,c,X,Y);
 for(const[side,s]of SIDES){
  const dt=Math.min(.055,Math.max(0,(q-.45)*4.5));
  const follow=add(release,mul(velocity,dt-dt*dt/(2*.055)));
  const guide=(q>.45&&q<.65)?blend(follow,far,pickup):c,hand=add(guide,v(s*.112,.150,0)),sh=p.joints[`${side}Shoulder`],d=sub(hand,sh);
  const target=(q>.45&&q<.65&&length(d)>.635)?add(sh,mul(unit(d),.635)):hand;
  const gather=smooth(frac(q,.46,.565))*(1-smooth(frac(q,.72,.90)));
  const initial=v(s*.3,.3,-1),pole=side==='right'?blend(initial,v(-.35,.70,.50),gather):initial;
  grasp(p,side,target,b.front,pole);
 }
 p.camera={yaw:60,pitch:12,viewBox:'-70 -33 495 402'};return p;
}
function shoulderCarry(t:number){
 const p=carryPose(t),sh=p.joints.rightShoulder,c=add(sh,v(-.025,.14454,.07)),b=bag(p,c,Z,Y);
 const normal=v(Math.sin(.4),-Math.cos(.4),0);
 supportHand(p,'right',add(b.at(.135,0,0),mul(normal,radius)),v(.434,-.901,0),mul(Z,-1),normal);
 const swing=.57*Math.tanh((p.joints.rightAnkle.z-p.joints.leftAnkle.z)/.20);
 raiseArm(p,'left',unit(v(-.16,-1,Math.sin(swing))),unit(v(-.08,-.72,.65+Math.sin(swing))));return p;
}
type Row=[string,string,string,string,string,(t:number)=>StudyPose,[string,string],[string,string]];
const rows:Row[]=[
 ['sandbag-to-shoulder','Sandbag to Shoulder','沙袋翻上肩','从地面拉起沙袋，先在大腿处调整，再伸髋把袋翻到右肩。','Lift the bag into the lap and drive it onto the right shoulder.',t=>floorLift(t,true),['地面起袋','Set at the bag'],['翻上右肩','Shoulder the bag']],
 ['sandbag-bear-hug-carry','Sandbag Bear-hug Carry','沙袋熊抱行走','双臂抱住胸前的沙袋，保持袋体贴近躯干，左右交替向前走。','Hug the bag close to the chest and carry it forward with alternating steps.',t=>bear(t,'walk'),['胸前环抱','Hug the load'],['迈步承重','Carry through the step']],
 ['sandbag-ground-to-lap','Sandbag Ground to Lap','沙袋从地面抱至大腿','屈膝屈髋抓住沙袋，将其提到大腿上短暂停稳，再放回地面。','Lift the bag from the floor onto the thighs, settle it there and return it to the ground.',t=>floorLift(t,false),['抓住沙袋','Grip the bag'],['大腿承袋','Lap the bag']],
 ['sandbag-bear-hug-squat','Sandbag Bear-hug Squat','沙袋熊抱深蹲','前臂环抱沙袋，保持胸前负重，在两脚间下蹲并站起。','Squat and stand with the bag held firmly in a bear hug.',t=>bear(t,'squat'),['环抱站稳','Stand with the bag'],['胸前负重下蹲','Squat with the load']],
 ['sandbag-front-loaded-good-morning','Sandbag Good Morning','沙袋前抱早安式','胸前抱紧沙袋，膝部微屈，髋向后移使上身前倾，再伸髋还原。','Hold the bag at the chest and hinge at the hips before returning upright.',t=>bear(t,'hinge'),['前抱准备','Brace the bag'],['髋铰链','Hinge']],
 ['sandbag-rotational-reverse-lunge','Rotational Sandbag Reverse Lunge','沙袋转体后撤弓步','右脚向后撤，沙袋转向左侧前腿外侧。收回后脚，将袋带回中央。','Step back and guide the bag around the outside of the front leg, then stand and return it to center.',rotatingLunge,['身前持袋','Center the bag'],['转向前腿外侧','Rotate beside the lead leg']],
 ['sandbag-plank-drag','Plank Sandbag Drag','平板支撑交叉拉沙袋','平板支撑中抬起异侧手，将沙袋贴地拖向另一侧，再用另一手拖回。','From plank drag the bag across the floor with the opposite hand, then switch.',drag,['袋在左侧','Bag on the left'],['拖向右侧','Drag to the right']],
 ['sandbag-clean-and-press','Sandbag Clean and Press','沙袋翻起推举','从地面将沙袋翻至胸前，伸臂推到头顶，再沿相反顺序放回。','Clean the bag to the chest, press it overhead, then reverse the sequence.',press,['准备起袋','Prepare to lift'],['头顶推举','Press overhead']],
 ['sandbag-over-bar','Sandbag Over Bar','沙袋抱举翻横杆','将沙袋从地面抱起，伸髋举过固定横杆，放手让袋落在另一侧。','Lift the sandbag and release it over the horizontal rail so it falls on the far side.',overBar,['抱起沙袋','Take the bag'],['越过横杆','Clear the rail']],
 ['sandbag-shoulder-carry','Sandbag Shoulder Carry','沙袋单肩负重行走','沙袋沿右肩纵向放置，右手稳定袋端，左臂自然摆动完成行走。','Carry the bag lengthwise over the right shoulder and steady it with the right hand.',shoulderCarry,['肩上负重','Load the shoulder'],['交替步进','Walk with the bag']]
];
export const sandbag500=rows.map(([id,en,zh,guide,english,pose,start,peak])=>repetition('strength',id,en,zh,guide,english,4.5,pose,start,peak,
 id.endsWith('over-bar')?[[0,'地面起袋','Lift from the ground'],[.35,'接近横杆','Approach the rail'],[.45,'过杆放手','Release beyond the rail'],[.54,'落在远侧','Land on the far side'],[.69,'从杆端拾回','Retrieve around the end']]:
 id.endsWith('clean-and-press')?[[0,'起袋','Set up'],[.34,'翻至胸前','Clean to the chest'],[.51,'推过头顶','Press overhead'],[.73,'放回胸前','Lower to the chest']]:undefined));
