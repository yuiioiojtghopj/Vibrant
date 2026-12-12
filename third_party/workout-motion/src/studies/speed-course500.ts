import {add,blend,cross,dot,mul,sub,unit,v} from './rig.js';
import type {StudyPose,Vec3} from './rig.js';
import {arm,SIDES,X,Y,Z} from './expansion-common.js';
import {course340Frame,course340Pose,courseDuration340,pivot340,station340,travel340} from './agility-course340.js';
import type {Course340,Step340} from './agility-course340.js';
import {entry} from './catalog500-entry.js';
import type {Entry,Mark} from './catalog500-entry.js';
import {foot,forefootFrame,legTo,plankPose,supportHand} from './bodyweight-common.js';
import {shoeGeometry} from './feet.js';
import {pad,rod} from './machine-common.js';
import {technicalSkip340Frame} from './speed-technique340.js';
import {openJumpArms} from './plyometric320-common.js';
import {halfKneel} from './mobility-common.js';
import {stance500} from './power-ball500.js';
import {mid} from './strength500-tools.js';
import {frac,jumpPose,smooth,turn} from './plyometric-common.js';

type Route={steps:Step340[];cones:Vec3[];marks:[number,string,string][]};
const route=():Route=>({steps:[station340(0,0,0,'turn',.36)],cones:[],marks:[[0,'准备','Set up']]});
function mark(r:Route,zh:string,en:string){r.marks.push([r.steps.length-1,zh,en]);}
function go(r:Route,x:number,z:number,n:number,h=0,style:Step340['style']='run',dt=.255){travel340(r.steps,x,z,n,h,style,dt);}
function stop(r:Route,n=2){
 const s=r.steps.at(-1)!;
 for(let i=0;i<n;i++)r.steps.push({...s,style:'turn',dt:.32,foot:undefined});
}
function build(id:string,en:string,zh:string,guide:string,translation:string,r:Route,extra?:(p:StudyPose,t:number,c:Course340)=>void):Entry{
 const end=r.steps.at(-1)!;
 if(Math.hypot(end.point.x,end.point.z)>.01){
  stop(r);go(r,0,0,Math.ceil(Math.hypot(end.point.x,end.point.z)/.20),end.heading,'walk',.34);
 }
 const lastHeading=r.steps.at(-1)!.heading,rotation=Math.round(lastHeading/(2*Math.PI))*2*Math.PI;
 if(Math.abs(lastHeading-rotation)>.001)pivot340(r.steps,rotation,6);
 stop(r,2);if(r.steps.length%2)stop(r,1);
 if(id.endsWith('sprint-start')||id==='block-start-sprint'){const dt=id==='prone-sprint-start'?1.70:1.25;r.steps[0].dt=dt;r.steps[r.steps.length-1].dt=dt;}
 const c:Course340={steps:r.steps,cones:r.cones,rotation},duration=courseDuration340(c);
 const marks:Mark[]=r.marks.map(([i,zh,en])=>[r.steps.slice(0,i).reduce((a,b)=>a+b.dt,0)/duration,zh,en]);
 return entry(id==='reactive-y-cut'||id.includes('stick')||id.includes('box-drill')||id.includes('direction')?'agility':'speed',id,en,zh,guide,translation,duration,
 t=>{const p=course340Pose(t,c);extra?.(p,t,c);return p;},marks);
}
function sprintCourse(dist=3.1){
 const r=route();
 for(let i=1;i<=9;i++)r.steps.push(station340(0,dist*(i/9)**1.32,0,'run',.34-.10*i/9));
 r.cones=[v(-.57,0,0),v(-.57,0,dist)];return r;
}
function sled(){
 const r=sprintCourse(2.8);mark(r,'完成牵引加速','Finish the tow');
 // Follow a broad loop so the tether and sled can also return to the start.
 const z=r.steps.at(-1)!.point.z,rad=.85;
 for(let i=1;i<=12;i++){const a=Math.PI*i/12;r.steps.push(station340(rad*(1-Math.cos(a)),z+rad*Math.sin(a),a,'run',.26));}
 go(r,2*rad,0,10,Math.PI,'run',.26);mark(r,'雪橇跟随转向','Tow on the return leg');
 for(let i=1;i<=12;i++){const a=Math.PI+Math.PI*i/12;r.steps.push(station340(rad*(1-Math.cos(a)),rad*Math.sin(a),a,'run',.26));}
 return build('sled-tow-sprint','Sled Tow Sprint','牵引雪橇冲刺','腰带牵引身后雪橇，交替蹬地加速，雪橇沿地面跟随。','Accelerate against the waist tether while the sled follows along the ground.',r,(p,t,c)=>{
  const {f,offset,index,q}=course340Frame(t,c),h=f.heading??0;
  const step=index+q,run=smooth(frac(step,0,1.6))*(1-smooth(frac(step,41,43)));
  const dy=(.77-f.hip.y)*(1-run);
  for(const k of ['leftHip','rightHip','leftShoulder','rightShoulder','leftElbow','rightElbow','leftWrist','rightWrist','head','neck'] as const)p.joints[k].y+=dy;
  for(const hand of Object.values(p.handContacts??{}))hand.center.y+=dy;
  for(const [side,sign]of SIDES){
   const foot=p.footFrames![side]!;
   legTo(p,side,p.joints[`${side}Ankle`],turn(v(sign*.075,0,1),h),foot.forward,foot.normal);
  }
  const beltBack=turn(v(0,0,-1),h),beltAcross=turn(X,h),waist=add(mid(p,'Hip'),v(0,.07,0)),hitch=add(waist,mul(beltBack,.105));
  const halfTurn=Math.PI*rad,lap=2*(z+halfTurn);
  // Arc length on the sled route, also defined before the start of each lap.
  function rail(s:number){
   const u=((s%lap)+lap)%lap;
   if(u<=z)return {point:v(0,.067,u),heading:0};
   if(u<=z+halfTurn){const a=(u-z)/rad;return {point:v(rad*(1-Math.cos(a)),.067,z+rad*Math.sin(a)),heading:a};}
   if(u<=2*z+halfTurn)return {point:v(2*rad,.067,2*z+halfTurn-u),heading:Math.PI};
   const a=Math.PI+(u-2*z-halfTurn)/rad;return {point:v(rad*(1-Math.cos(a)),.067,rad*Math.sin(a)),heading:a};
  }
  const head=index<9?offset.z:index<21?z+rad*Math.max(0,Math.min(Math.PI,h)):index<31?2*z+halfTurn-offset.z:2*z+halfTurn+rad*(h-Math.PI);
  const worldHitch=add(hitch,offset);
  let lo=head-2.5,hi=head;
  for(let k=0;k<35;k++){
   const s=(lo+hi)/2,track=rail(s),anchor=add(track.point,turn(v(0,0,.32),track.heading)),d=sub(worldHitch,anchor);
   if(dot(d,d)>1.54**2)lo=s;else hi=s;
  }
  const track=rail((lo+hi)/2),base=sub(track.point,offset),back=turn(v(0,0,-1),track.heading),across=turn(X,track.heading);
  const tip=add(base,mul(back,-.32)),local=(a:number,b:number,y:number)=>add(add(base,mul(across,a)),add(mul(back,b),v(0,y,0)));
  p.apparatus!.rods=[...p.apparatus!.rods!,rod('front-tie',local(-.22,-.32,0),local(.22,-.32,0),.026),...[-1,1].map(sign=>rod('runner'+sign,local(sign*.20,-.37,-.041),local(sign*.20,.32,-.041),.026)),
   rod('loading-pin',base,add(base,v(0,.29,0)),.014),...Array.from({length:12},(_,i)=>{
   const point=(k:number)=>add(waist,add(mul(beltAcross,.15*Math.sin(k*Math.PI/6)),mul(beltBack,.105*Math.cos(k*Math.PI/6))));
   return rod('belt-'+i,point(i),point(i+1),.012);
  })];
  p.apparatus!.pads=[pad('load-platform',base,back,.51,.44,Y,across,.023)];
  p.apparatus!.rollers=[{id:'sled-plates',center:add(base,v(0,.036,0)),axis:Y,length:.072,radius:.17}];
  p.apparatus!.cables=[{id:'towline',a:hitch,b:tip}];
 });
}
function curve(){
 const r=route(),radius=2.45;
 for(let i=1;i<=40;i++){
  const a=2*Math.PI*i/40;r.steps.push(station340(radius*(1-Math.cos(a)),radius*Math.sin(a),a,'run',.30-.06*Math.min(1,i/8)));
  if(i===6)mark(r,'弧线加速','Build speed on the curve');if(i===20)mark(r,'沿切线迈步','Follow the bend');if(i===33)mark(r,'继续弯道跑','Continue around');
 }
 r.cones=[v(.56,0,0),v(2.45,0,1.85),v(4.30,0,0),v(2.45,0,-1.85)];
 return build('curve-sprint','Curve Sprint','弧线加速跑','沿弯道连续加速，足迹和脚尖随弯道转向，重心略向内偏。','Run the bend, progressively turning the feet and leaning into the curve.',r,(p,t,c)=>{
  const {f}=course340Frame(t,c),offset=turn(v(.044,0,0),f.heading??0);
  for(const k of ['head','neck','leftShoulder','rightShoulder','leftElbow','rightElbow','leftWrist','rightWrist']as const)p.joints[k]=add(p.joints[k],offset);
 });
}
function shuffleStop(){
 const r=route();go(r,1.55,0,9,0,'shuffle',.23);mark(r,'外脚制动','Brake on the outside foot');stop(r,3);mark(r,'低姿定住','Hold the low stance');go(r,0,0,9,0,'shuffle',.26);
 for(let i=9;i<=13;i++)r.steps[i].foot=v(r.steps[i].point.x+(i%2?.22:-.22),.07,0);
 r.cones=[v(0,0,.53),v(1.55,0,.53)];
 return build('lateral-shuffle-and-stick','Lateral Shuffle and Stick','侧向滑步急停定住','横向滑步，外侧脚制动，两脚落地后保持低姿，再侧移返回。','Shuffle sideways and brake on the outside foot. Hold low before shuffling back.',r,(p,t,c)=>{
  const {index,q,offset}=course340Frame(t,c);
  const amount=index===9?smooth(q):index===10||index===11?1:index===12?1-smooth(q):0;
  if(amount){const pose=stance500(.745,0,.22,[v(1.55-offset.x-.22,.07,0),v(1.55-offset.x+.22,.07,0)]);
   const joints=p.joints,hips=mid(p,'Hip'),hip=blend(hips,mid(pose,'Hip'),amount),up=unit(blend(unit(sub(mid(p,'Shoulder'),hips)),v(0,Math.cos(.22),Math.sin(.22)),amount));
   for(const[side,s]of SIDES){
    const ankle=blend(joints[`${side}Ankle`],pose.joints[`${side}Ankle`],amount),wrist=blend(joints[`${side}Wrist`],pose.joints[`${side}Wrist`],amount);
    const pole=unit(sub(joints[`${side}Elbow`],joints[`${side}Shoulder`]));
    joints[`${side}Hip`]=add(hip,v(s*.1,0,0));joints[`${side}Shoulder`]=add(add(hip,mul(up,.49)),v(s*.2,0,0));
    legTo(p,side,ankle,blend(v(s*.075,0,1),v(s*.15,0,1),amount));arm(joints,side,wrist,blend(pole,v(s*.45,-.8,.1),amount));
   }
   joints.neck=add(hip,mul(up,.605));joints.head=add(hip,mul(up,.725));
  }
 });
}
function reactive(){
 const r=route();go(r,0,1.35,5);mark(r,'观察提示','Read the signal');go(r,0,1.69,2);pivot340(r.steps,.58,2);mark(r,'向右支路切入','Cut onto the indicated branch');go(r,1.27,3.45,7,.58);mark(r,'在支路加速','Accelerate along the branch');
 r.cones=[v(-.46,0,1.65),v(.98,0,1.40),v(-1.23,0,3.45),v(1.96,0,3.60)];
 return build('reactive-y-cut','Reactive Y Cut','视标反应Y字变向','先向前加速，读取标志牌指向后切入对应的斜向支路。','Accelerate toward the split. Read the directional signal and cut along the indicated branch.',r,(p,t,c)=>{
  const {offset,index}=course340Frame(t,c),base=sub(v(-.66,.72,2.15),offset),d=index>=5?1:-1;
  p.apparatus!.rods=[...p.apparatus!.rods!,rod('signal-post',sub(base,v(0,.702,0)),base,.018),
   rod('signal-bracket',base,add(base,v(0,.10,0)),.013),rod('arrow',add(base,v(-d*.16,.10,0)),add(base,v(d*.16,.10,0)),.012),...[-1,1].map(s=>rod('arrow-tip'+s,add(base,v(d*.16,.10,0)),add(base,v(d*.06,.10+s*.07,0)),.012))];
 });
}
type Start='three'|'block'|'kneel'|'prone';
function startPose(kind:Start){
 if(kind==='prone')return plankPose(.56);
 if(kind==='kneel'){
  const p=halfKneel(.15,.39),pitch=-2.1136;
  foot(p,'left',p.joints.leftAnkle,v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));return p;
 }
 const p=stance500(.456,-.10,1.37,[v(-.14,.07,.14),v(.14,.11,-.33)]);
 const rear=forefootFrame(-.70);legTo(p,'right',v(.14,rear.height,-.33),Z,rear.forward,rear.normal);
 if(kind==='block'){
  for(const[side,s]of SIDES){const f=forefootFrame(s>0?-.86:-.56);
   legTo(p,side,v(s*.14,f.height+.045,s<0?.15:-.33),Z,f.forward,f.normal);}
 }
 for(const[side,s]of SIDES){if(kind==='block'||s<0)supportHand(p,side,v(s*.23,0,.47),v(s*.53,-.14,-.62));}
 return p;
}
function startDrill(kind:Start,id:string,en:string,zh:string,guide:string,english:string){
 const r=sprintCourse(2.46);r.steps.unshift(station340(0,0,0,'turn',.90));r.marks=[[0,'起跑姿势','Set position'],[1,'推离起点','Drive out'],[4,'交替加速','Accelerate in alternating steps'],[9,'完成加速段','Finish the acceleration']];
 const first=startPose(kind);
 if(kind==='block'){
  for(const point of Object.values(first.joints))point.z-=.45;
  for(const c of Object.values(first.handContacts??{}))c.center.z-=.45;
  for(const point of first.groundContacts??[])point.z-=.45;
 }
 const firstSh=mid(first,'Shoulder'),firstHip=mid(first,'Hip');
 return build(id,en,zh,guide,english,r,(p,t,c)=>{
  const {index,q,offset}=course340Frame(t,c),last=c.steps.length-1;
  let amount=index===0?1-smooth(frac(q,.16,1)):index===last?smooth(q):0;
  if(kind==='prone'&&amount>.64){
   const floor=plankPose(.118186616913+(.56-.118186616913)*smooth(frac(1-amount,0,.36)));
   Object.assign(p,{joints:floor.joints,handContacts:floor.handContacts,footFrames:floor.footFrames,groundContacts:floor.groundContacts});return;
  }
  if(kind==='prone')amount/=.64;
  const trunk=kind==='prone'?smooth(frac(amount,0,.52)):amount;
  if(amount>0){
   const j=p.joints,old=mid(p,'Hip'),hip=blend(old,firstHip,trunk),up=unit(blend(unit(sub(mid(p,'Shoulder'),old)),unit(sub(firstSh,firstHip)),trunk));
   for(const[side,s]of SIDES){
    const fu=(kind==='kneel'?s<0:s>0)?smooth(frac(amount,.52,1)):smooth(frac(amount,0,.52));
    const ankle=blend(j[`${side}Ankle`],first.joints[`${side}Ankle`],fu);
    if(kind==='prone')ankle.x+=s*.03*4*fu*(1-fu);
    const kneeHint=blend(sub(j[`${side}Knee`],j[`${side}Hip`]),sub(first.joints[`${side}Knee`],first.joints[`${side}Hip`]),amount);
    const elbowHint=blend(sub(j[`${side}Elbow`],j[`${side}Shoulder`]),sub(first.joints[`${side}Elbow`],first.joints[`${side}Shoulder`]),trunk);
    const wrist=blend(j[`${side}Wrist`],first.joints[`${side}Wrist`],trunk);
    j[`${side}Hip`]=add(hip,v(s*.10,0,0));j[`${side}Shoulder`]=add(add(hip,mul(up,.49)),v(s*.20,0,0));
    const initialFloor=Math.min(...shoeGeometry(first,side).points.map(point=>point.y));
    const f1=first.footFrames?.[side]??{forward:Z,normal:Y},pitch=Math.atan2(f1.forward.y,f1.forward.z)*fu;
    const f=v(0,Math.sin(pitch),Math.cos(pitch)),n=v(0,Math.cos(pitch),-Math.sin(pitch));
    foot(p,side,ankle,f,n);
    const shoeFloor=Math.min(...shoeGeometry(p,side).points.map(point=>point.y));
    ankle.y+=Math.max(0,initialFloor)*fu-shoeFloor+(kind==='block'||kind==='prone'?.14:.12)*4*fu*(1-fu);
    // Preserve the bend direction at each endpoint by interpolating the actual poles.
    const aim=unit(sub(ankle,j[`${side}Hip`]));
    const projected=sub(kneeHint,mul(aim,dot(kneeHint,aim)));
    const safePole=Math.hypot(projected.x,projected.y,projected.z)>.003?projected:cross(X,up);
    const blockBlend=smooth(frac(amount,0,.12))*smooth(frac(1-amount,0,.10));
    const kneePole=kind==='prone'?add(cross(aim,X),v(s*(.075*(1-amount)+1.1*4*fu*(1-fu)),0,0)):
     blend(unit(safePole),unit(add(cross(aim,X),v(s*(kind==='block'?.40:.20),0,0))),blockBlend);
    legTo(p,side,ankle,kneePole,f,n);
    const sh=j[`${side}Shoulder`],d=sub(wrist,sh),target=add(sh,mul(unit(d),Math.min(.589,Math.hypot(d.x,d.y,d.z))));
    arm(j,side,target,elbowHint);
   }
   if(kind==='prone'&&amount>=.52){p.handContacts=first.handContacts;for(const[side]of SIDES){j[`${side}Elbow`]=first.joints[`${side}Elbow`];j[`${side}Wrist`]=first.joints[`${side}Wrist`];}}
   if(amount>.9999){Object.assign(j,first.joints);p.handContacts=first.handContacts;p.footFrames=first.footFrames;}
   j.neck=add(add(hip,mul(up,.49)),mul(up,.115));j.head=add(j.neck,mul(up,.12));
  }
  if(kind==='block'){
   const rail=(q:Vec3)=>sub(q,offset);p.apparatus!.rods=[...p.apparatus!.rods!,rod('block-spine',rail(v(0,.024,-1.02)),rail(v(0,.024,-.08)),.024)];
   p.apparatus!.pads=SIDES.map(([side])=>{const f=first.footFrames![side]!,a=first.joints[`${side}Ankle`];
    const top=add(a,add(mul(f.forward,.075),mul(f.normal,-.07))),mount=add(top,mul(f.normal,-.056));
    const pivot=v(mount.x,.031,mount.z),spine=v(0,.031,mount.z);
    p.apparatus!.rods=[...p.apparatus!.rods!,rod(side+'-block-carriage',rail(spine),rail(pivot),.016),
     rod(side+'-pedal-bracket',rail(pivot),rail(mount),.017)];
    return pad(side+'-block',rail(top),f.forward,.28,.14,f.normal,X,.056);});
  }
 });
}
const starts: [Start,string,string,string,string,string][]=[
 ['three','three-point-sprint-start','Three-point Sprint Start','三点式起跑','错步下蹲以一手撑地，先推离支撑手与前脚，再连续跑出。','Use one hand and two feet in the start, then push away into acceleration.'],
 ['block','block-start-sprint','Block Start Sprint','起跑器蹲踞起跑','双脚抵住起跑器斜板，双掌在起点，蹬板后依次离开起跑器。','Set both feet on the starting blocks and drive off the pedals into the first strides.'],
 ['kneel','half-kneeling-sprint-start','Half-kneeling Sprint Start','半跪起跑','从单膝跪地起始，蹬起前脚带动后腿，再快速连接前几步。','Drive off the lead foot from half kneeling and accelerate into the opening strides.'],
 ['prone','prone-sprint-start','Prone Sprint Start','俯卧起身冲刺','正面俯卧，先推起上身并收脚，再向前方加速跑出。','Push up from prone, bring the feet under the body and accelerate forward.']
];
export const speedFirst500=[sled(),curve(),shuffleStop(),reactive(),...starts.map(args=>startDrill(...args))];

function shuffleCross(){
 const r=route();go(r,1.05,0,7,0,'shuffle',.25);mark(r,'侧滑接近标志','Shuffle to the marker');
 for(let i=1;i<=8;i++){
  const x=1.05+.22*i,s=i%2===0?-1:1;
  r.steps.push({...station340(x,0,0,'turn',.25),foot:v(x+s*.03,.07,s*.28),swingForward:s*.04});
 }
 mark(r,'交叉步继续侧跑','Continue the crossover run');
 r.cones=[v(1.05,0,.64),v(2.8,0,.64)];
 return build('shuffle-to-crossover-run','Shuffle to Crossover Run','侧滑接交叉步跑','先用侧滑步，随后令跨越脚从支撑脚身前越过，保持侧向移动。','Start with a shuffle, then cross the trailing leg in front to continue sideways.',r);
}
function backward(){
 const r=route();go(r,0,2.0,7);mark(r,'缩短步幅制动','Brake with shorter steps');
 go(r,0,2.35,3,0,'turn',.29);mark(r,'保持面向前方','Keep facing forward');
 go(r,0,-.72,11,0,'run',.28);mark(r,'连续后退跑','Continue backpedaling');r.cones=[v(-.55,0,2.35),v(-.55,0,-.72)];
 return build('sprint-to-backpedal','Sprint to Backpedal','前冲制动接后退跑','向前跑至标志处制动，保持身体面向前方，随即后退跑。','Sprint to the marker, brake and backpedal without turning the chest around.',r);
}
function skip():Entry{
 return entry('speed','lateral-skip','Lateral Skip','侧向跳步跑','身体面向前方，以同脚小跳接换脚的节奏向侧面移动。','Face forward and travel sideways with a step-hop rhythm, changing the support foot after each hop.',1.4,t=>{
  const {f,offset}=technicalSkip340Frame(t),scale=.47;
  for(const[i,[,sign]]of SIDES.entries()){
   const pt=f.ankles[i],pitch=f.pitches[i],adjust=.19*Math.cos(pitch)+.07*Math.sin(pitch)-.19;
   f.ankles[i]=v(sign*.195+(pt.z+adjust)*scale,pt.y,.09*sign-adjust);
  }
  f.hip=v(f.hip.z*scale,f.hip.y,0);
  const p=openJumpArms(jumpPose(f,v(offset.z*scale,0,0),{yaw:29,pitch:14,viewBox:'-40 -12 435 375'}));
  p.apparatus={rods:Array.from({length:13},(_,i)=>{const x=(i-6)*.188-offset.z*scale;return rod('track-'+i,v(x,.004,.36),v(x,.004,.50),.004);})};return p;
 },[[0,'侧向迈步','Step sideways'],[.16/1.4,'同脚起跳','Hop on the same foot'],[.38/1.4,'同脚接回','Land on that foot'],[.50,'换侧跳步','Switch support']]);
}
function fastFeet(){
 const r=route();for(let i=0;i<8;i++)r.steps.push(station340(0,0,0,'shuffle',.125));
 mark(r,'快速踏步结束','Finish the quick contacts');
 for(let i=1;i<=9;i++)r.steps.push(station340(0,2.50*(i/9)**1.38,0,'run',.24));
 mark(r,'步幅逐渐拉长','Lengthen the strides');r.cones=[v(-.55,0,0),v(-.55,0,2.5)];
 return build('fast-feet-to-sprint','Fast Feet to Sprint','原地快速踏步接冲刺','原地快速交替踏步，然后逐步加长步幅向前冲出。','Alternate quick contacts in place, then accelerate forward with progressively longer strides.',r);
}
function turnRun(){
 const r=route();go(r,0,-1.30,5,0,'run',.28);mark(r,'后退观察','Backpedal while looking forward');
 pivot340(r.steps,Math.PI,5);mark(r,'分步转髋','Turn the hips over the planted foot');
 go(r,0,-3.50,8,Math.PI,'run',.24);mark(r,'转身回追','Accelerate in pursuit');r.cones=[v(-.50,0,-1.30),v(.55,0,-3.50)];
 return build('speed-turn-run','Speed Turn Run','转髋回追跑','先后退，随后转动髋肩改变朝向，向原后方加速回追。','Backpedal, turn the hips and shoulders, then accelerate in the former backward direction.',r);
}
function flying(){
 const r=route();for(let i=1;i<=10;i++)r.steps.push(station340(0,2.9*(i/10)**1.35,0,'run',.32-.10*i/10));
 mark(r,'进入高速区','Enter the fast zone');go(r,0,5.3,7,0,'run',.22);mark(r,'离开高速区','Exit the fast zone');
 for(let i=1;i<=6;i++)r.steps.push(station340(0,5.3+1.20*(1-(1-i/6)**1.5),0,'run',.22+.12*i/6));
 mark(r,'区外减速','Decelerate beyond the zone');r.cones=[v(-.52,0,2.9),v(.52,0,2.9),v(-.52,0,5.3),v(.52,0,5.3)];
 return build('flying-sprint','Flying Sprint','助跑后行进间冲刺','先助跑加速，在两组标志间维持较高速度，越过末端后逐渐减速。','Build speed before the marked zone, hold the fast pace through it and decelerate afterward.',r);
}
function square(){
 const r=route();go(r,0,1.65,6);mark(r,'转为横移','Change to a shuffle');
 go(r,1.65,1.65,10,0,'shuffle');mark(r,'保持朝向后退','Backpedal while facing forward');
 go(r,1.65,0,6,0,'run',.28);mark(r,'横移返回','Shuffle back across');go(r,0,0,10,0,'shuffle');
 r.cones=[v(-.39,0,-.39),v(-.39,0,2.04),v(2.04,0,2.04),v(2.04,0,-.39)];
 return build('four-corner-box-drill','Four-corner Box Drill','四角方框跑','按顺序完成前跑、横向滑步、后退跑和反向横移，绕出完整方框。','Run forward, shuffle, backpedal and shuffle back around the four corners.',r);
}
function fiveOhFive(){
 const r=route();go(r,0,10,31,0,'run',.25);mark(r,'通过计时线','Cross the timing line');
 go(r,0,14.65,15,0,'run',.23);
 const plant=station340(0,14.875,Math.PI/2,'turn',.29);
 plant.foot=v(.06,.07,15);r.steps.push(plant);mark(r,'五米线植足','Plant at the five-metre line');
 r.steps.push(station340(0,14.59,Math.PI,'run',.255));mark(r,'转身重新加速','Turn and accelerate back');
 go(r,0,10,15,Math.PI,'run',.24);mark(r,'再次通过计时线','Recross the timing line');go(r,0,8.85,5,Math.PI,'run',.30);
 r.cones=[v(-.60,0,10),v(.60,0,10),v(-.60,0,15),v(.60,0,15)];
 return build('five-oh-five-change-of-direction','505 Change of Direction','505变向折返跑','助跑越过计时线，前进五米植足掉头，再向反方向穿过同一条线。','Accelerate through the gate, plant five metres beyond it and return through the same gate.',r,(p,t,c)=>{
  const {offset}=course340Frame(t,c);
  p.apparatus!.rods=[...p.apparatus!.rods!,...[10,15].map((z,i)=>rod('line-'+i,sub(v(-.55,.001,z),offset),sub(v(.55,.001,z),offset),.002))];
 });
}
export const speedSecond500=[shuffleCross(),backward(),skip(),fastFeet(),turnRun(),flying(),square(),fiveOhFive()];
