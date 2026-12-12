import { add, BODY, cross,dot,length, mul, sub, unit, v } from './rig.js';
import type {StudyPose,Vec3} from './rig.js';
import {cycle,SIDES,X,Y,Z} from './expansion-common.js';
import {foot,forefootFrame,legTo} from './bodyweight-common.js';
import {dumbbellRomanianDeadliftStudy} from './expansion-lower.js';
import {legPressPose} from './machines-lower.js';
import {landSquat} from './strength-bar500.js';
import {cableStation,attachCableHandle,idleArm} from './cable-common.js';
import {rod,roller} from './machine-common.js';
import {stance500} from './power-ball500.js';
import {grasp,repetition} from './strength500-tools.js';
import {frac,norm,smooth} from './plyometric-common.js';

function kickstand(t:number){
 const p=dumbbellRomanianDeadliftStudy.pose(t),j=p.joints,frame=forefootFrame(-.78);
 const front=v(-.14,.07,.045),rear=v(.13,frame.height,-.22);
 // Keep the weight over the front shoe. The back forefoot marks the balance point.
 legTo(p,'left',front,Z);
 legTo(p,'right',rear,Z,frame.forward,frame.normal);
 j.leftToe=add(front,v(0,-.045,.17));
 for(const[side,sign]of SIDES){
  const hand=p.handholds![side]!,reach=unit(sub(j[`${side}Wrist`],j[`${side}Elbow`]));
  hand.palmNormal=mul(X,-sign);hand.thumb=mul(unit(cross(hand.palmNormal,reach)),sign);hand.grip='neutral';
 }
 return p;
}
function calfPress(t:number){
 const a=cycle(t),p=legPressPose(.34,false),plate=p.apparatus!.pads!.find(x=>x.id==='footplate')!;
 const forward=plate.axis,normal=plate.normal!,angle=.21-.77*a;
 const shoeForward=add(mul(forward,Math.cos(angle)),mul(normal,Math.sin(angle)));
 const shoeNormal=add(mul(normal,Math.cos(angle)),mul(forward,-Math.sin(angle)));
 const ankle=p.joints.rightAnkle;
 const support=angle>0?(.120-.07*Math.sin(angle))/Math.cos(angle):.19;
 const toeOffset=add(mul(shoeForward,support),mul(shoeNormal,-.07));
 const toe=add(ankle,toeOffset),shift=mul(normal,dot(sub(toe,plate.center),normal));
 const move=(point:Vec3)=>add(point,shift);
 for(const [side]of SIDES)foot(p,side,p.joints[`${side}Ankle`],shoeForward,shoeNormal);
 // A short plate leaves the heels free while both forefeet press its lower edge.
 p.apparatus!.pads=p.apparatus!.pads!.map(x=>x===plate?{...plate,center:add(move(plate.center),mul(forward,.225)),length:.33}:x);
 p.apparatus!.rollers=p.apparatus!.rollers!.map(x=>({...x,center:move(x.center)}));
 const shortPlate=p.apparatus!.pads!.find(x=>x.id==='footplate')!;
 p.apparatus!.rods=p.apparatus!.rods!.map(x=>{
  if(!x.id.includes('sled'))return x;
  const backFace=add(add(shortPlate.center,mul(forward,-.095)),mul(normal,-shortPlate.thickness));
  return {...x,a:x.id.includes('brace')?add(backFace,v(Math.sign(x.a.x)*.29,0,0)):move(x.a),b:move(x.b)};
 });
 return p;
}
// Swivelling wheel on a stand-off. The working cable leaves the pitch circle
// along its tangent, while the two fork cheeks meet the ends of the axle.
function routePulley(p:StudyPose,column:Vec3,direction:Vec3){
 const ap=p.apparatus!,wheel=ap.rollers![0],rope=ap.cables![0];
 const center=add(column,mul(unit(v(direction.x,0,direction.z)),.15));
 const toHandle=sub(rope.b,center),dist=length(toHandle),line=unit(toHandle);
 const axis=unit(cross(line,Y)),ratio=wheel.radius/dist;
 const radial=add(mul(line,ratio),mul(unit(cross(axis,line)),Math.sqrt(1-ratio**2)));
 rope.a=add(center,mul(radial,wheel.radius));
 wheel.center=center;wheel.axis=axis;
 const swivel=add(center,v(0,-.075,0));
 const mounts=[rod('pulley-bracket',v(column.x,swivel.y,column.z),swivel,.013)];
 ap.rollers=[...ap.rollers!,roller('pulley-axle',center,.13,.010,axis)];
 for(const [side,s]of SIDES){
  const offset=mul(axis,s*.050),cheek=add(swivel,offset);
  mounts.push(rod(side+'-fork-base',swivel,cheek,.008),rod(side+'-fork-cheek',cheek,add(center,offset),.010));
 }
 ap.rods=[...ap.rods!,...mounts];
}
function cableArm(t:number,triceps:boolean){
 const a=cycle(t),p=stance500(.89,0,.045),j=p.joints,sh=j.rightShoulder;
 const upper=unit(triceps?v(.18,-.93,.34):v(.13,-.97,-.25));
 const elbow=add(sh,mul(upper,BODY.upperArm));
 const angle=triceps?1.86-1.65*a:.12+2.20*a;
 const toward=triceps?unit(v(-.67,0,.74)):Z;
 const transverse=unit(sub(toward,mul(upper,dot(toward,upper))));
 const forearm=add(mul(upper,Math.cos(angle)),mul(transverse,Math.sin(angle)));
 j.rightElbow=elbow;j.rightWrist=add(elbow,mul(forearm,BODY.forearm));
 const anchor=triceps?v(-.73,1.88,.36):v(.41,.12,-.72);
 cableStation(p,triceps?'high':'low',anchor);
 attachCableHandle(p,'right',anchor,X);
 const hand=p.handholds!.right!;
 routePulley(p,anchor,triceps?v(1,0,-.2):v(-.15,0,1));
 const palmar=unit(cross(hand.axis,forearm));hand.palmNormal=mul(palmar,triceps?1:-1);
 hand.thumb=unit(cross(hand.palmNormal,forearm));idleArm(p,'left');return p;
}
function pallof(t:number){
 const q=norm(t),out=q<=.5?q*2:2-2*q;
 const first=smooth(frac(out,.08,.39)),second=smooth(frac(out,.45,.78)),travel=.32;
 const left=-.17+travel*second,right=.17+travel*first,x=(first+second)*travel/2;
 const h=.875+.015*Math.sin(Math.PI*(first+second))**2;
 const p=stance500(h,0,.04),j=p.joints;
 for(const k of Object.keys(j) as (keyof typeof j)[])j[k]=add(j[k],v(x,0,0));
 legTo(p,'left',v(left,.07+.070*Math.sin(Math.PI*second),0),v(-.16,0,1));
 legTo(p,'right',v(right,.07+.070*Math.sin(Math.PI*first),0),v(.16,0,1));
 const center=v(x,1.35,.612),anchor=v(-.98,1.35,.612),socket=add(center,v(-.11,0,0));
 cableStation(p,'side',sub(anchor,mul(Y,.042)),1.7);
 p.apparatus!.rollers=p.apparatus!.rollers!.map(r=>({...r,axis:Z}));
 for(const [side,s] of SIDES)grasp(p,side,add(center,v(0,s*.047,0)),Y,v(s,-.5,.05));
 p.apparatus!.rods=[...p.apparatus!.rods!,rod('shared-grip',add(center,mul(Y,-.084)),add(center,mul(Y,.084)),.012),...[-1,1].map(s=>rod('handle-edge'+s,add(center,mul(Y,s*.084)),socket,.008))];
 p.apparatus!.cables=[{id:'tension',a:anchor,b:socket}];routePulley(p,sub(anchor,mul(Y,.042)),X);p.camera={yaw:24,pitch:11,viewBox:'-65 -18 500 385'};return p;
}
export const gymExtras500=[
 repetition('dumbbell','kickstand-dumbbell-romanian-deadlift','Kickstand Dumbbell Romanian Deadlift','支脚式哑铃罗马尼亚硬拉','左脚承重，右脚后撤半步以前掌辅助平衡。髋向后移，两只哑铃沿腿侧下放。','Keep the left foot loaded and balance on the rear forefoot. Push the hips back as both dumbbells descend.',4,kickstand,['错步站稳','Set the staggered stance'],['髋向后移','Hinge over the lead leg']),
 repetition('machine','leg-press-calf-press','Leg Press Calf Press','腿举机前掌提踵','前掌压住踏板边缘，保持膝角，推起滑车后让脚跟受控下沉。','Set the forefeet on the plate edge. Keep the knees steady and press the sled by pointing the feet.',3.5,calfPress,['脚跟下沉','Lower the heels'],['前掌推车','Press through the forefeet']),
 repetition('barbell','landmine-lateral-lunge','Landmine Lateral Lunge','地雷杆侧弓步','两手把地雷杆端托在胸前，髋移向右侧，屈右膝下沉，再推回中央。','Hold the sleeve in front of the chest. Shift right, bend the loaded knee and push back to center.',4,t=>landSquat(t,true),['宽距站立','Stand wide'],['右侧承重','Load the right leg']),
 repetition('cable','behind-body-cable-curl','Behind-the-body Cable Curl','身后低位绳索弯举','低滑轮位于身后，右上臂保持在躯干后侧，屈肘拉起再缓慢伸肘。','Face away from the low pulley. Keep the working upper arm behind the body through the curl.',3.7,t=>cableArm(t,false),['身后起拉','Start behind the body'],['屈肘到顶','Finish the curl']),
 repetition('cable','pallof-walkout','Pallof Walkout','抗旋转侧走','手柄在胸前伸出，保持胸廓朝前，向右侧步离开滑轮，再沿原路返回。','Hold the handle out in front. Step sideways away from the pulley and return with the chest facing forward.',4.8,pallof,['伸臂准备','Hold the arms out'],['两脚并进','Finish stepping out'],[[0,'胸前伸臂','Hold in front'],[.17,'右脚侧跨','Lead foot steps out'],[.38,'左脚跟进','Trail foot follows'],[.5,'最远位置','Hold at the far point'],[.81,'向滑轮返回','Step back toward the pulley']]),
 repetition('cable','cross-body-cable-triceps-extension','Cross-body Cable Triceps Extension','交叉绳索三头伸展','右手握对侧高位滑轮，将手柄从胸前向右髋外伸直，再屈肘返回。','Hold the opposite high cable. Extend the elbow diagonally toward the working hip and return.',3.6,t=>cableArm(t,true),['屈肘起始','Start with the elbow bent'],['斜向伸肘','Extend across the body'])
];
