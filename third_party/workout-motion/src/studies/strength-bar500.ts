import { add,bendJoint,BODY,dot,mul,sub,unit,v } from './rig.js';
import type { StudyPose } from './rig.js';
import { cycle,SIDES,X,Y,Z } from './expansion-common.js';
import { legTo } from './bodyweight-common.js';
import { stance500 } from './power-ball500.js';
import { barAt,dbAt,grasp,landmineLoad,mid,repetition,restPins,trackKnee } from './strength500-tools.js';
import { conventionalDeadliftStudy } from './deadlifts.js';
import { forefootFrame } from './bodyweight-common.js';
import { splitJerkBase } from './gym-strength-push360.js';
import { legPressPose } from './machines-lower.js';
import { benchStudy } from './bench.js';
import { pad,rod } from './machine-common.js';
import { cleanChannel } from './clean.js';
import { norm,smooth,frac } from './plyometric-common.js';
import { idleArm } from './cable-common.js';
const lift=cleanChannel([[0,0],[.08,0],[.44,1],[.51,1],[.90,0],[1,0]]);
function pendlay(t:number){
 const a=lift(norm(t)),p=stance500(.762+.016*a,-.28,1.40-.035*a);
 const y=.225+(.707445-.225)*a,z=.19+(-.022185-.19)*smooth(frac(a,.56,1));
 // The initial arm is nearly long and both full-size plates settle on the floor.
 return barAt(p,v(0,y,z),.35,.225,v(.65,0,-1));
}
function groundRackFeet(p:StudyPose){
 p.exactFeetContours=true;
 for(const [side] of SIDES){
  const toeDirection=sub(p.joints[`${side}Toe`],p.joints[`${side}Ankle`]);
  (p.footFrames??={})[side]={forward:unit(v(toeDirection.x,0,toeDirection.z)),normal:Y};
 }
}
// The underlying studies put their bar on the wrist line. Preserve those
// long-arm paths and seat the shaft on the distal grip line of both palms.
function rackGripCenter(p:StudyPose,side:'left'|'right',width:number){
 const j=p.joints,wrist=j[`${side}Wrist`],reach=unit(sub(wrist,j[`${side}Elbow`]));
 const target=add(wrist,mul(reach,.05)),sh=j[`${side}Shoulder`],arm=sub(target,sh);
 const x=(side==='left'?-1:1)*width;
 return v(x,sh.y+Math.sign(arm.y)*Math.sqrt(arm.x**2+arm.y**2-(x-sh.x)**2),target.z);
}
function gripRackBar(p:StudyPose,width:number){
 for(const [side]of SIDES){
  const center=rackGripCenter(p,side,width),pole=sub(p.joints[`${side}Elbow`],p.joints[`${side}Shoulder`]);
  grasp(p,side,center,X,pole);
 }
 const grip=p.handholds!.right!.center;
 p.bar!.center=v(0,grip.y,grip.z);
 p.grips={left:p.handholds!.left!.center,right:grip};
}
function partialPull(t:number){
 const q=.17+.29*lift(norm(t)),p=conventionalDeadliftStudy.pose(q),base=rackGripCenter(conventionalDeadliftStudy.pose(.17),'right',.2972);
 gripRackBar(p,.2972);
 groundRackFeet(p);return restPins(p,base.y-.018-2.7/264,base.z-.14,base.z+.18);
}
export function landSquat(t:number,lateral=false){
 const a=cycle(t),angle=(lateral?.74:.82)-(lateral?.20:.28)*a,head=lateral?.25*a:0;
 const z=1.76-1.71*Math.cos(angle)*Math.cos(head)-.30,x=lateral?.35*a:0,p=stance500((lateral?.81:.90)-(lateral?.32:.36)*a,z-.08*a,.09+.15*a,[v(-.19,.07,.18),v(.19,.07,.18)]);
 if(lateral){for(const k of Object.keys(p.joints) as (keyof typeof p.joints)[])if(!k.endsWith('Knee')&&!k.endsWith('Ankle')&&!k.endsWith('Toe'))p.joints[k]=add(p.joints[k],v(x,0,0));
 for(const[side,s]of SIDES)legTo(p,side,v(s*.44,.07,.18),v(s*.36,0,1));
 trackKnee(p,'right',Z,a*a*(3-2*a));}
 return landmineLoad(p,angle,head);
}
const pullPhase=cleanChannel([[0,0],[.07,0],[.20,.42],[.30,1],[.64,1],[.83,.49],[.95,0],[1,0]]);
const turnover=cleanChannel([[0,0],[.20,0],[.29,.26],[.40,1],[.64,1],[.79,.32],[.89,0],[1,0]]);
const catchDip=cleanChannel([[0,0],[.29,0],[.40,1],[.50,.87],[.62,0],[1,0]]);
function snatch(t:number,single:boolean){
 const q=norm(t),rise=pullPhase(q),over=turnover(q),dip=catchDip(q);
 const baseY=single?.47889:.55460,baseZ=single?-.34669:-.34069,standY=single?.92758:.93037;
 const hipY=baseY+(standY-baseY)*rise-(standY-.85413)*dip,hipZ=baseZ+(.03296-baseZ)*rise-.04148*dip;
 const lean=1.10*(1-rise)+.035*rise+.100*dip,width=single?.23:.21;
 const p=stance500(hipY,hipZ,lean,[v(-width,.07,0),v(width,.07,0)]),sh=mid(p,'Shoulder');
 const bottomY=single?.095:.225,x=single?.215*over+.11*Math.sin(Math.PI*over):0;
 const z=(single?.12:.133)*(1-rise)+.055*rise+.28*Math.sin(Math.PI*over)+(single?.13*smooth(frac(rise,0,.38))*(1-smooth(frac(over,.50,.95))):.175*smooth(frac(rise,0,.23))*(1-smooth(frac(rise,.60,1))));
 const half=single?0:.52,wristX=single?x:half;
 const span=Math.sqrt(.639**2-(wristX-.20)**2-(z-sh.z)**2);
 // At both ends the grip approaches full arm length. The turnover keeps the
 // implement ahead of the face while the lifter moves underneath it.
 const floorEnd=Math.max(sh.y-span,bottomY);
 const center=v(x,floorEnd+(sh.y+span-floorEnd)*over,z);
 if(single){
  for(const[side,sign]of SIDES){
   const toeOut=.29,forward=v(sign*Math.sin(toeOut),0,Math.cos(toeOut));
   legTo(p,side,p.joints[`${side}Ankle`],v(sign*.8,0,1),forward,Y);
  }
  for(const[side]of SIDES)trackKnee(p,side,p.footFrames![side]!.forward,1);
  const pole=v(1,.22,-.45),elbow=bendJoint(p.joints.rightShoulder,center,BODY.upperArm,BODY.forearm+.05,pole);
  const reach=unit(sub(center,elbow)),azimuth=over*Math.PI/2,seed=v(Math.sin(azimuth),0,Math.cos(azimuth));
  const axis=unit(sub(seed,mul(reach,dot(seed,reach)*smooth(frac(rise,0,.20)))));
  dbAt(p,'right',center,axis,pole,.095);idleArm(p,'left');
 }
 else barAt(p,center,half,.225,v(.85,.24,-.60));
 p.camera={yaw:49,pitch:10,viewBox:'-65 -55 495 430'};return p;
}
function overheadSquat(t:number){
 const a=cycle(t),p=stance500(.905-.36*a,-.19*a,.045+.33*a),sh=mid(p,'Shoulder');
 const z=.05,half=.54,y=sh.y+Math.sqrt(.639**2-(half-.20)**2-(z-sh.z)**2);
 return barAt(p,v(0,y,z),half,.16,v(.7,-.2,-.9));
}
function splitJerk(t:number){
 const q=norm(t),p=splitJerkBase.pose(q),split=smooth(frac(q,.245,.37));
 const rear=1-smooth(frac(q,.50,.61)),front=1-smooth(frac(q,.43,.52));
 for(const[side,s]of SIDES){
  const travel=split*(s<0?front:rear),base=p.joints[`${side}Ankle`],distance=s<0?.31:-.30;
  const f=forefootFrame(s>0?-.79*travel:0),lift=.08*Math.sin(Math.PI*travel)**2;
  const ankle=v(base.x,Math.max(base.y,f.height)+lift,base.z+distance*travel);
  legTo(p,side,ankle,v(s*.16,0,1),f.forward,f.normal);
 }
 return p;
}
function unilateralLegPress(t:number){
 const p=legPressPose(t,false),rest=v(-.34,.28,.11);legTo(p,'left',rest,v(-.4,1,0));p.apparatus!.pads=[...p.apparatus!.pads!,pad('idle-footrest',add(rest,v(0,-.07,.055)),Z,.36,.20,Y,X,.035)];
 p.apparatus!.rods=[...p.apparatus!.rods!,rod('footrest-support',v(-.34,.025,.14),v(-.34,.175,.14),.022),rod('footrest-base',v(-.34,.025,.14),v(0,.025,.14),.022)];return p;
}
function pinBench(t:number){
 const q=.14+.36*lift(norm(t)),p=benchStudy.pose(q),c=rackGripCenter(benchStudy.pose(.14),'right',.34);
 gripRackBar(p,.34);
 p.bench={...p.bench!,height:.5386345,end:.189315};
 p.joints.head=v(p.joints.head.x,.6322353,p.joints.head.z);
 groundRackFeet(p);return restPins(p,c.y-.018-2.7/264,c.z-.22,c.z+.22);
}
function seal(t:number){
 const a=lift(norm(t)),p=stance500(.86,-.37,Math.PI/2,[v(-.20,.07,-.62),v(.20,.07,-.62)]);
 const padTop=.735,padThickness=.065,shaftRadius=2.7/(2*132);
 const hang=.23287,finish=padTop-padThickness-shaftRadius;
 const center=v(0,hang+(finish-hang)*a,.145-.140*a);
 // The short chest pad ends in front of the thighs. Its two uprights flank the bar path.
 const supports=[{base:-.35,top:-.20},{base:.20,top:.20}];
 p.apparatus={
  pads:[pad('chest-bench',v(0,padTop,0),Z,.46,.285,Y,X,padThickness)],
  rods:supports.flatMap(({base,top},i)=>[
   rod('bench-post-'+i,v(0,.025,base),v(0,padTop-padThickness,top),.025),
   rod('bench-foot-'+i,v(-.30,.025,base),v(.30,.025,base),.025)
  ])
 };
 return barAt(p,center,.32,.16,v(.70,0,-1));
}
export const gymBar500=[
 repetition('strength','pendlay-row','Pendlay Row','潘德雷划船','保持近水平的髋铰链姿势，每次从地面静止起拉至下肋，再将杠片放稳。','Hinge with the back nearly level. Row from a dead stop and let the plates settle between pulls.',3.7,pendlay,['杠片着地','Plates on the floor'],['肘向后拉','Drive the elbows back']),
 repetition('strength','barbell-rack-pull','Barbell Rack Pull','架上硬拉','杠放在膝附近的保险杆上，伸膝伸髋站直，再放回两个固定支点。','Lift from safety pins near knee level and return the shaft to the same two supports.',4,partialPull,['保险杆承杠','Shaft on the pins'],['伸髋站直','Stand in extension']),
 repetition('strength','landmine-goblet-squat','Landmine Goblet Squat','地雷杆杯式深蹲','双手在胸前扶住杆端，随杠的圆弧下蹲和站起。','Hold the sleeve at the chest and follow its arc as you squat and stand.',4.1,t=>landSquat(t),['胸前扶杆','Hold the sleeve at the chest'],['下蹲到底','Sit into the squat']),
 repetition('dumbbell','single-arm-dumbbell-power-snatch','Single-arm Dumbbell Power Snatch','单臂哑铃力量抓举','右手持铃伸髋上拉，快速穿手至头顶，在浅蹲里接住后站直。','Accelerate the dumbbell, punch under it and stand from the shallow overhead catch.',3.6,t=>snatch(t,true),['低位持铃','Set the dumbbell low'],['头顶接铃','Catch overhead'],[[0,'低位','Set low'],[.26,'伸髋','Extend'],[.4,'浅蹲接铃','Catch in a quarter squat'],[.62,'站直','Stand']]),
 repetition('barbell','barbell-overhead-squat','Overhead Squat','杠铃过顶深蹲','宽握将杠稳定在头顶，屈髋屈膝下蹲，站起时肘部保持伸展。','Keep a wide overhead grip and squat with the shaft balanced over the feet.',4.3,overheadSquat,['头顶稳定','Stabilize overhead'],['最低点','Bottom of the squat']),
 repetition('barbell','split-jerk','Split Jerk','分腿挺举','先屈膝预载再蹬地，前后分腿钻杠并伸肘接住，逐脚收回。','Dip and drive, split the feet to receive the bar overhead and recover in steps.',3.7,splitJerk,['前架','Front rack'],['分腿锁定','Lock out in the split'],[[0,'前架','Front rack'],[.14,'预蹲','Dip'],[.25,'送杠','Drive'],[.38,'前后分腿接杠','Receive in the split'],[.61,'逐步并脚','Recover the feet']]),
 repetition('barbell','power-snatch','Power Snatch','杠铃力量抓举','宽握从地面拉起，杠升高时迅速下沉到杠下，以较高蹲姿锁定。','Pull with a wide grip, turn the bar over and receive it overhead above a full squat.',3.8,t=>snatch(t,false),['宽握准备','Set the wide grip'],['头顶接杠','Receive overhead'],[[0,'起杠','Set up'],[.25,'伸髋上拉','Extend'],[.40,'钻杠接住','Move under the bar'],[.62,'站直','Stand tall']]),
 repetition('machine','single-leg-leg-press','Single-leg Leg Press','单腿器械蹬腿','右脚贴住踏板推动滑车，左脚置于独立脚托，骨盆保持稳定。','Press the sled with the right leg while the left foot rests on a separate support.',4,unilateralLegPress,['单脚贴板','Place the working foot'],['右腿伸展','Extend the working leg']),
 repetition('barbell','barbell-pin-bench-press','Pin Bench Press','卧推架销起推','从胸部上方的保险销起推，每次下放到销上短暂停住。','Start with the shaft resting on the pins above the chest. Press and return to a dead stop.',4,pinBench,['杠在架销上','Rest on the pins'],['完成推举','Finish the press']),
 repetition('barbell','barbell-seal-row','Barbell Seal Row','俯卧平凳杠铃划船','胸腹俯卧在高凳上，双臂从凳下垂直起拉，肘向身后移动。','Lie face down on the raised bench and row the bar toward its underside.',4,seal,['手臂下垂','Hang the arms'],['拉向凳下','Row toward the bench'])
];
