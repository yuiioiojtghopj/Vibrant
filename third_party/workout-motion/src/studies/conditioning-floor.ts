import { add, blend, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { arm, SIDES, study, Y, Z } from './expansion-common.js';
import { legTo, plankPose, supportHand } from './bodyweight-common.js';
import { groundPose, openHand } from './mobility-common.js';
import { absorb, ballistic, flightVelocity, frame, frac, jumpPose, launch, norm, plantedAnkle, smooth } from './plyometric-common.js';

/** A following camera: adding .40*t to the image restores fixed world contacts. */
function crawlStep(q:number){const t=norm(q),stance=.60;if(t<stance)return {z:.12-.40*t,y:0};const u=(t-stance)/(1-stance);return {z:-.12-.16*u+.40*smooth(u),y:.075*Math.sin(Math.PI*u)**2};}
export const bearCrawlStudy=study('bear-crawl','Bear Crawl','熊爬','膝盖离地，以对侧手脚成对交替向前移动；躯干保持低位，镜头跟随前进。',p=>{
 const t=norm(p),pose=groundPose(v(0,.56,0),unit(v(0,.055,1)));
 for(const[side,s]of SIDES){const h=crawlStep(t+(s<0?0:.5)),f=crawlStep(t+(s<0?.5:0)),pitch=-.95,ankle=plantedAnkle(v(s*.15,.07,-.40+f.z),pitch);ankle.y+=f.y;
 legTo(pose,side,ankle,Z,v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));
 supportHand(pose,side,v(s*.26,h.y,.54+h.z),v(s,-.1,-.3));}
 pose.camera={yaw:68,pitch:18,viewBox:'-35 125 435 245'};return pose;
},[{phase:0,label:'右手与左脚支撑'},{phase:.30,label:'右手与左脚向前'},{phase:.5,label:'左手与右脚支撑'},{phase:.8,label:'左手与右脚向前'}],2200);
export const crabWalkStudy=study('crab-walk','Crab Walk','蟹行','胸口朝上、臀部离地，双掌和双脚交替承重，以对侧手脚成对向后行走。',p=>{
 const t=norm(p),pose=groundPose(v(0,.37,0),unit(v(0,.25,-.968)));
 for(const[side,s]of SIDES){const h=crawlStep(t+(s<0?0:.5)),f=crawlStep(t+(s<0?.5:0));legTo(pose,side,v(s*.18,.07+f.y,.49-f.z),Y);supportHand(pose,side,v(s*.28,h.y,-.56-h.z),v(s,-.3,.2),Z);}
 pose.camera={yaw:66,pitch:20,viewBox:'-35 120 435 250'};return pose;
},[{phase:0,label:'左掌与右脚承重'},{phase:.30,label:'对侧手脚后移'},{phase:.5,label:'右掌与左脚承重'},{phase:.8,label:'另一对手脚后移'}],2400);

const squatHip=v(0,.43,-.12),squatUp=unit(v(0,.30,1));
function burpeeSquat(a:number):StudyPose {
 const start=jumpPose(frame(v(0,.925,-.20),[v(-.17,.07,-.20),v(.17,.07,-.20)],.025,.08,.25)),startUp=v(0,Math.cos(.025),Math.sin(.025));const pose=groundPose(blend(v(0,.925,-.20),squatHip,a),unit(blend(startUp,squatUp,a)));
 const endpoint=groundPose(squatHip,squatUp);
 for(const[side,s]of SIDES){legTo(pose,side,v(s*.17,.07,-.20),v(s*.075,0,1));const shoulder=pose.joints[`${side}Shoulder`],endShoulder=endpoint.joints[`${side}Shoulder`],target=v(s*.27,.038,.47),initial=sub(start.joints[`${side}Wrist`],start.joints[`${side}Shoulder`]),relative=blend(initial,sub(target,endShoulder),a);arm(pose.joints,side,add(shoulder,relative),blend(sub(start.joints[`${side}Elbow`],start.joints[`${side}Shoulder`]),v(s*.8,.15,-.6),a));openHand(pose,side,Z,Y);const wrist=pose.joints[`${side}Wrist`];pose.handContacts![side]!.center=add(wrist,v(0,-.024,.05));}
 return pose;
}
function burpeeTransfer(a:number):StudyPose {
 const high=plankPose(),j=high.joints,hips=mul(add(j.leftHip,j.rightHip),.5),shoulders=mul(add(j.leftShoulder,j.rightShoulder),.5),baseHip=blend(squatHip,hips,a),baseUp=unit(blend(squatUp,unit(sub(shoulders,hips)),a)),fixedShoulder=add(baseHip,mul(baseUp,.49)),liftedHip=add(baseHip,v(0,.06*Math.sin(Math.PI*a)**2,0));liftedHip.z=fixedShoulder.z-Math.sqrt(.49**2-(fixedShoulder.y-liftedHip.y)**2);const pose=groundPose(liftedHip,unit(sub(fixedShoulder,liftedHip)));
 for(const[side,s]of SIDES){const end=j[`${side}Ankle`],ankle=blend(v(s*.17,.07,-.20),end,a),pitch=-1.10*a;ankle.y=-.19*Math.sin(pitch)+.07*Math.cos(pitch)+.15*Math.sin(Math.PI*a)**2;legTo(pose,side,ankle,blend(v(s*.075,0,1),v(0,-1,0),smooth(frac(a,.80,1))),v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));supportHand(pose,side,v(s*.27,0,.52),v(s*.8,.15,-.6));}
 return pose;
}
export const burpeeStudy=study('burpee','Burpee','波比跳','下蹲撑地、双脚后跳成平板，完成一次俯卧撑，再收脚起身跳起，落地后进入下一次。',p=>{
 const t=norm(p);let pose:StudyPose;
 if(t<.16)pose=burpeeSquat(smooth(t/.16));
 else if(t<.26)pose=burpeeTransfer(smooth(frac(t,.16,.26)));
 else if(t<.54){const u=(t-.26)/.28;pose=plankPose(.604-.394*Math.sin(Math.PI*u)**2);}
 else if(t<.64)pose=burpeeTransfer(1-smooth(frac(t,.54,.64)));
 else if(t<.76)pose=burpeeSquat(1-smooth(frac(t,.64,.76)));
 else {const flats:[Vec3,Vec3]=[v(-.17,.07,-.20),v(.17,.07,-.20)],standing=frame(v(0,.925,-.20),flats,.025,.08,.25),take={...frame(v(0,.96,-.20),flats,.025,2.8,.12),pitches:[-.65,-.65] as [number,number]};take.ankles=flats.map(f=>plantedAnkle(f,-.65)) as [Vec3,Vec3];const velocity=flightVelocity(take,take,.45);
 const f=t<.82?launch(standing,take,frac(t,.76,.82),.27,velocity,flats):t<.92?ballistic(take,take,frac(t,.82,.92),.45,.06):absorb(take,standing,frac(t,.92,1),.36,v(0,-velocity.y,0),flats);if(t>=.82&&t<.92){const q=frac(t,.82,.92);f.ankles=take.ankles.map(a=>add(a,v(0,.30*Math.sin(Math.PI*q)**2,0))) as [Vec3,Vec3];}pose=jumpPose(f);}
 const support=t<.16?smooth(t/.16):t<.64?1:t<.76?1-smooth(frac(t,.64,.76)):0;for(const[side,s]of SIDES){const reach=unit(sub(pose.joints[`${side}Wrist`],pose.joints[`${side}Elbow`])),forward=unit(blend(reach,Z,support)),normal=unit(blend(v(s,0,0),Y,support));openHand(pose,side,forward,normal);pose.handContacts![side]!.center=sub(pose.handContacts![side]!.center,mul(pose.handContacts![side]!.normal,.024*support));}pose.groundContacts=[];pose.surfaceFeet=true;pose.exactSurfaceContours=true;pose.shorts={hipFlexion:true,anchoredWaist:true,continuousYoke:true};pose.localOcclusion={hips:true,elbows:true};pose.camera={yaw:64,pitch:13,viewBox:'-55 -50 475 430'};return pose;
},[{phase:0,label:'站立准备'},{phase:.16,label:'下蹲双掌撑地'},{phase:.26,label:'后跳成平板'},{phase:.40,label:'屈肘俯卧撑'},{phase:.64,label:'双脚收回'},{phase:.87,label:'双臂上举跳起'}],4500);
export const floorConditioningStudies=[bearCrawlStudy,crabWalkStudy,burpeeStudy] as const;
