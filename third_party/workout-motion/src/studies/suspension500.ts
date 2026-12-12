import {add,bendJoint,blend,BODY,cross,dot,length,mul,sub,unit,v} from './rig.js';
import type {StudyPose,Vec3} from './rig.js';
import {cycle,SIDES,X,Y,Z} from './expansion-common.js';
import {foot,forefootFrame,legTo,plankPose} from './bodyweight-common.js';
import {pistolPose} from './strength-lower.js';
import {suspensionChestPressStudy,suspensionHamstringCurlStudy,suspensionRowStudy} from './accessory-suspension.js';
import {applyTorsoCurve} from './torso-curve.js';
import {pad,rod} from './machine-common.js';
import {grasp,mid,repetition} from './strength500-tools.js';
import {stance500} from './power-ball500.js';

function tower(p:StudyPose,z:number,height:number){
 const w=.82;
 p.apparatus={rods:[rod('crossbar',v(-w,height,z),v(w,height,z),.022),
  ...SIDES.flatMap(([side,s])=>[rod(side+'-column',v(s*w,.025,z),v(s*w,height,z),.023),rod(side+'-base',v(s*w,.025,z-.27),v(s*w,.025,z+.27),.025)])],cables:[]};
 p.camera={yaw:60,pitch:11,viewBox:'-92 -28 515 410'};delete p.handholds;
}
// Solve the two fixed distances. The pole selects a point on the circle where
// the strap sphere intersects the shoulder-reach sphere.
function onStrap(shoulder:Vec3,anchor:Vec3,reach:number,strap:number,pole:Vec3){
 const delta=sub(anchor,shoulder),d=length(delta),direction=unit(delta);
 if(d>=reach+strap||d<=Math.abs(reach-strap))throw new RangeError('Suspension anchor outside reach');
 const along=(reach*reach-strap*strap+d*d)/(2*d),radial=unit(sub(pole,mul(direction,dot(pole,direction))));
 return add(shoulder,add(mul(direction,along),mul(radial,Math.sqrt(reach*reach-along*along))));
}
function handle(p:StudyPose,side:'left'|'right',at:Vec3,anchor:Vec3,elbow:Vec3){
 const cable=unit(sub(anchor,at)),j=p.joints;
 // A swivelling grip lies perpendicular to the strap and working forearm.
 const e=bendJoint(j[`${side}Shoulder`],at,BODY.upperArm,BODY.forearm+.05,elbow);
 const gripAxis=cross(cable,sub(at,e)),across=length(gripAxis)>.001?unit(gripAxis):unit(sub(X,mul(cable,cable.x))),apex=add(at,mul(cable,.13)),a=add(at,mul(across,-.079)),b=add(at,mul(across,.079));
 grasp(p,side,at,across,elbow);
 p.apparatus!.rods=[...p.apparatus!.rods!,rod(side+'-grip',a,b,.012),rod(side+'-frame-a',a,apex,.008),rod(side+'-frame-b',b,apex,.008)];
 p.apparatus!.cables=[...p.apparatus!.cables!,{id:side+'-strap',a:anchor,b:apex}];
}
function sling(p:StudyPose,side:'left'|'right',surface:Vec3,anchor:Vec3,forward=Z,normal=Y){
 p.apparatus!.pads=[...p.apparatus!.pads??[],pad(side+'-foot-cradle',surface,forward,.14,.135,normal,X,.012)];
 p.apparatus!.cables=[...p.apparatus!.cables!,...[-1,1].map(s=>({id:side+'-stirrup-'+s,a:anchor,b:add(surface,mul(X,s*.0675))}))];
}
function pistol(t:number){
 const p=pistolPose(t,true),a=cycle(t),z=1.05,h=2.13;tower(p,z,h);delete p.handContacts;
 for(const[side,s]of SIDES){const anchor=v(s*.21,h,z),sh=p.joints[`${side}Shoulder`];
  handle(p,side,onStrap(sh,anchor,.59-.048*a,1.37,v(s*.12,-.6,1)),anchor,v(s*.5,-.7,-.15));}
 return p;
}
function fwdTuck(t:number){
 const a=cycle(t),p=plankPose(.61),h=1.88,z=-.604,dist=1.62,sh=mid(p,'Shoulder');
 const angle=.205-.25*a,up=v(0,Math.sin(angle),Math.cos(angle)),hip=sub(sh,mul(up,BODY.torso));
 for(const [side,sign]of SIDES)p.joints[`${side}Hip`]=add(hip,v(sign*BODY.hipHalf,0,0));
 applyTorsoCurve(p,{pelvisUp:up,flexion:0});
 tower(p,z,h);delete p.groundContacts;
 for(const[side,s]of SIDES){
  const anchor=v(s*.14,h,z),travel=-.23+.55*a,floor=add(anchor,v(0,-Math.sqrt(dist**2-travel**2),travel)),ankle=add(floor,v(0,.07,-.045));
  legTo(p,side,ankle,v(s*.08,-1,.8));sling(p,side,floor,anchor);
 }
 return p;
}
function rearLunge(t:number){
 const a=cycle(t),h=1.95,z=-.61,anchor=v(.17,h,z),swing=.20-.38*a,dist=1.56;
 const support=add(anchor,v(0,-Math.sqrt(dist**2-swing**2),swing)),f=forefootFrame(-.69),rear=add(support,sub(mul(f.normal,.07),mul(f.forward,.13)));
 const p=stance500(.895-.31*a,-.035-.09*a,.09+.17*a,[v(-.16,.07,.12),rear]);
 legTo(p,'right',rear,Z,f.forward,f.normal);tower(p,z,h);sling(p,'right',support,anchor,f.forward,f.normal);
 for(const[side,s]of SIDES){const sh=p.joints[`${side}Shoulder`];p.joints[`${side}Elbow`]=add(sh,v(s*.045,-.287,.0929));p.joints[`${side}Wrist`]=add(p.joints[`${side}Elbow`],v(0,.04,.282179));}
 return p;
}
type Standing='power'|'y'|'biceps'|'triceps'|'fly';
function supported(t:number,kind:Standing){
 const a=cycle(t),facingAway=kind==='triceps'||kind==='fly',p=facingAway?suspensionChestPressStudy.pose(t):suspensionRowStudy.pose(t);
 const h=kind==='y'?2.25:kind==='fly'||kind==='biceps'?2.15:2.02;
 const z=kind==='triceps'?((.24**2+1.28**2+.822**2-.155**2-1.10**2-.725**2-2*.21*(.24-.155)-2*h*(1.28-1.10))/(2*(.822-.725))):kind==='y'?.729963:kind==='fly'?-.887841:kind==='biceps'?.737564:facingAway?-.87:.61;
 tower(p,z,h);
 if(kind==='power'){
  const axis=unit(sub(mid(p,'Shoulder'),mid(p,'Hip'))),turn=-.81+.98*a;
  const across=add(mul(X,Math.cos(turn)),mul(cross(axis,X),Math.sin(turn))),sh=mid(p,'Shoulder');
  for(const[side,s]of SIDES)p.joints[`${side}Shoulder`]=add(sh,mul(across,s*BODY.shoulderHalf));
  p.headSide=across;p.torsoCurve={pelvisUp:axis,flexion:0,twist:turn};
 }
 for(const[side,s]of SIDES){
  if(kind==='power'&&side==='left'){
   const sh=p.joints.leftShoulder,start=unit(v(-.56,-.65,-.70)),end=unit(v(.38,.77,.77));
   const angle=Math.acos(dot(start,end)),tangent=unit(sub(end,mul(start,dot(start,end))));
   const reach=add(mul(start,Math.cos(angle*a)),mul(tangent,Math.sin(angle*a)));
   p.joints.leftElbow=add(sh,mul(reach,BODY.upperArm));p.joints.leftWrist=add(p.joints.leftElbow,mul(reach,BODY.forearm));continue;
  }
  const sh=p.joints[`${side}Shoulder`],anchor=v(s*(kind==='y'?.26:kind==='fly'?.49:kind==='biceps'?.24:.21),h,z);
  let span=.61,pole=v(s*.12,-.8,1),strap=1.65,elbow=v(s*.5,-.45,-.7);
  switch(kind){
   case 'power':span=.625-.30*a;pole=v(.35,-.67,.5);break;
   case 'y':span=.633;strap=1.496346;pole=unit(blend(v(s*.041109,.446836,.893671),v(s*.440204,.782586,-.440204),a));break;
   case 'biceps':{
    const from=v(s*.223937,.999141,-.028959),to=v(s*.17,1.25,-.31);
    const arc=unit(blend(sub(from,anchor),sub(to,anchor),a));
    handle(p,side,add(anchor,mul(arc,1.382856)),anchor,v(s*.4,.78,1));continue;
   }
   case 'triceps':{
    const goal=v(s*.155,1.10,.725),from=v(s*.24,1.28,.822);
    const az=(dot(from,from)-dot(goal,goal)-2*anchor.x*(from.x-goal.x)-2*h*(from.y-goal.y))/(2*(from.z-goal.z));
    const fixed=v(anchor.x,h,az),distance=length(sub(fixed,from));
    const arc=unit(blend(sub(from,fixed),sub(goal,fixed),a));
    handle(p,side,add(fixed,mul(arc,distance)),fixed,v(s*.20,-.32,1));continue;
   }
   case 'fly':span=.633;pole=unit(blend(v(-s*.217777,-.236714,.946858),v(s*.920731,.128902,.368292),a));strap=2.026448;elbow=v(s*.9,-.4,-.3);break;
  }
  handle(p,side,onStrap(sh,anchor,span,strap,pole),anchor,elbow);
 }
 return p;
}
function runner(t:number){
 const p=suspensionHamstringCurlStudy.pose(.21),anchorZ=1.18,h=1.90,hips=mid(p,'Hip');
 tower(p,anchorZ,h);
 for(const [side,s]of SIDES){
  const a=(1-s*Math.cos(2*Math.PI*t))/2,theta=.38+.47*a,knee=add(p.joints[`${side}Hip`],v(0,BODY.thigh*Math.sin(theta),BODY.thigh*Math.cos(theta)));
  const anchor=v(s*.14,h,anchorZ),target=add(anchor,v(0,.07,.055));
  const ankle=onStrap(knee,target,BODY.shin,1.72,v(0,-1,1));
  p.joints[`${side}Knee`]=knee;foot(p,side,ankle);
  const support=add(ankle,v(0,-.07,-.055));sling(p,side,support,anchor);
 }
 p.groundContacts=[v(-.28,0,hips.z),v(.28,0,hips.z)];return p;
}
function sprintStart(t:number){
 const a=cycle(t),p=stance500(.82+.07*a,.08+.10*a,.38-.08*a,[v(-.13,.07,0),v(.15,.12,-.14)]),sh=mid(p,'Shoulder'),anchorZ=-.82,h=1.85;
 tower(p,anchorZ,h);const f=forefootFrame(-.67+.34*a);
 const first=forefootFrame(-.67),toeZ=.19*first.forward.z-.07*first.normal.z;
 legTo(p,'left',v(-.13,f.height,toeZ-.19*f.forward.z+.07*f.normal.z),Z,f.forward,f.normal);
 const rear=forefootFrame(-.68*(1-a));
 const ankle=v(.15,rear.height+.40*a,-.19+.51*a);legTo(p,'right',ankle,Z,rear.forward,rear.normal);
 for(const[side,s]of SIDES){const anchor=v(s*.78,h,anchorZ),at=onStrap(add(sh,v(s*.2,0,0)),anchor,.32+.045*a,1.62,v(s,-.45,.55));
  handle(p,side,at,anchor,v(s*.20,-.7,.12));}return p;
}
type Info=[string,string,string,string,string,(t:number)=>StudyPose,[string,string],[string,string]];
const sequence:Info[]=[
 ['suspension-assisted-pistol-squat','Suspension-assisted Pistol Squat','悬吊带辅助单腿蹲','左脚承重，两手扶带；右腿向前伸，屈左膝下蹲后沿原路站起。','Hold the straps for assistance and lower over the left foot as the free leg extends forward.',pistol,['单脚站立','Stand on one leg'],['单腿下蹲','Lower into the pistol']],
 ['suspension-knee-tuck','Suspension Knee Tuck','悬吊带双膝收腹','双掌撑地、双脚悬吊，把双膝一起收向胸前，再伸腿回到平板。','Keep the palms planted and draw both suspended feet forward by tucking the knees.',fwdTuck,['悬吊平板','Suspend the feet'],['双膝收近','Tuck both knees']],
 ['suspension-power-pull','Suspension Power Pull','悬吊带单臂转体划船','右手持一柄，转身展开左臂，再随右臂划拉转回锚点。','Hold one strap in the right hand. Rotate away and open the left arm, then row and reach toward the anchor.',t=>supported(t,'power'),['转开伸臂','Rotate open'],['划拉转回','Row and rotate in']],
 ['suspension-rear-foot-lunge','Suspension Rear-foot Lunge','悬吊带后脚弓步','右脚前掌置于脚环，左脚固定，屈左膝下沉时让后脚向后摆。','Place the rear foot in the cradle and lower over the planted leg as the rear leg travels back.',rearLunge,['单脚入环','Set the rear foot'],['前腿屈膝','Bend the front leg']],
 ['suspension-y-fly','Suspension Y Fly','悬吊带Y字上举','面对锚点向后倾，保持肘近直，双臂沿斜上方分开举成Y形。','Lean back and raise the straight arms into a Y while bringing the body more upright.',t=>supported(t,'y'),['向后倾斜','Lean back'],['展开成Y形','Raise into a Y']],
 ['suspension-biceps-curl','Suspension Biceps Curl','悬吊带二头弯举','面对锚点，肘部抬高，弯曲双肘将额头拉向握柄。','Face the anchor, keep the elbows lifted and curl the forehead toward the handles.',t=>supported(t,'biceps'),['伸臂后倾','Lean back with long arms'],['屈肘拉近','Curl toward the handles']],
 ['suspension-triceps-press','Suspension Triceps Press','悬吊带三头伸展','背向锚点，以前掌支撑。屈肘使握柄靠近额侧，再伸肘推回。','Face away from the anchor. Bend the elbows toward the forehead, then straighten the arms.',t=>supported(t,'triceps'),['伸肘支撑','Support with long arms'],['屈肘靠近额侧','Bring the grips toward the forehead']],
 ['suspension-hamstring-runner','Suspension Hamstring Runner','悬吊带交替腿弯举','双脚后跟置脚环、抬髋，交替把两侧脚跟向臀部拉近。','Bridge with the heels suspended and alternately pull each foot toward the hips.',runner,['交替起始','Set the alternating legs'],['交换屈膝侧','Switch the bent knee']],
 ['suspension-chest-fly','Suspension Chest Fly','悬吊带夹胸','背向锚点，双臂近直向两侧展开，胸部下降，再收臂推离。','Face away and open the arms with a soft elbow. Bring the handles together as the chest rises.',t=>supported(t,'fly'),['双手在前','Hold the handles in front'],['双臂外展','Open the arms']],
 ['suspension-sprinter-start','Suspension Sprinter Start','悬吊带短跑起步驱膝','背向锚点将握柄置于胸侧，左脚蹬地，右膝向前上方提起。','Face away with the handles by the chest. Push through the left foot and drive the right knee forward.',sprintStart,['错步前倾','Lean from a split stance'],['向前驱膝','Drive the knee']]
];
export const suspension500=sequence.map(([id,en,zh,guide,english,pose,start,peak])=>repetition('strength',id,en,zh,guide,english,4,pose,start,peak));
