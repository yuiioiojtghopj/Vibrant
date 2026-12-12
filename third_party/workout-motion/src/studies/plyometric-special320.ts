import { add, blend, BODY, mul, sub, unit, v } from './rig.js';
import { study } from './expansion-common.js';
import { absorb, between, flatFeet, flightVelocity, frac, frame, jumpPose, launch, norm, plant, smooth, turn } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
import { verticalFrame } from './plyometric-basic.js';
import { quarterFrame } from './plyometric-advanced.js';
import { contactFlight, flightAnkleEdge, openJumpArms } from './plyometric320-common.js';

function downStep(a:JumpFrame,b:JumpFrame,q:number,moving:0|1):JumpFrame {
 const f=between(a,b,q),s=smooth(frac(q,0,.65)),from=a.ankles[moving],to=b.ankles[moving];
 f.ankles[moving]=blend(from,to,s);f.ankles[moving].y=from.y+.08*Math.sin(Math.PI*frac(q,0,.65))**2+(to.y-from.y)*smooth(frac(q,.65,1));
 f.ankles[1-moving]=a.ankles[1-moving];return f;
}
export const lateralBoxJumpOverStudy=study('lateral-box-jump-over','Lateral Box Jump-over','侧向跳上箱并越箱','双脚侧向跳上固定矮箱，站稳后向另一侧逐脚走下；下一轮反向越箱，区别于跳回原侧。',phase=>{
 const p=norm(phase),half=p<.5?0:1,t=(p*2-half)*5.6,sign=half===0?1:-1;
 const floor=flatFeet(v(-.67,0,0)),high=flatFeet(v(0,.32,0)),endFeet=flatFeet(v(.67,0,0));
 const start=frame(v(-.67,.925,0),floor),low=frame(v(-.67,.68,-.15),floor,.33,-.55,.3);
 const take=plant(frame(v(-.62,.995,.015),floor,.05,1.80,.35),floor,[-.48,-.48]),land=plant(frame(v(0,1.235,0),high,.16,.65,.60),high,[-.12,-.12]);
 const bottom=frame(v(0,.98,-.12),high,.32,.18,.60),top=frame(v(0,1.245,0),high),oneDown=frame(v(.32,.80,0),[high[0],endFeet[1]],.10,.28,.5),end=frame(v(.67,.925,0),endFeet),velocity=flightVelocity(take,land,.60);let f:JumpFrame;
 if(t<.35)f=between(start,low,t/.35);
 else if(t<.60)f=launch(low,take,frac(t,.35,.60),.25,velocity,floor);
 else if(t<1.20)f=contactFlight(take,land,frac(t,.60,1.20),.60,.16);
 else if(t<1.40)f=absorb(land,bottom,frac(t,1.20,1.40),.20,add(velocity,v(0,-9.81*.60,0)),high);
 else if(t<1.85)f=between(bottom,top,frac(t,1.40,1.85));
 else if(t<2.15)f=top;
 else if(t<3.45)f=downStep(top,oneDown,frac(t,2.15,3.45),1);
 else if(t<4.75)f=downStep(oneDown,end,frac(t,3.45,4.75),0);
 else f=end;
 if(sign<0){f.hip.x=-f.hip.x;f.ankles=[{...f.ankles[1],x:-f.ankles[1].x},{...f.ankles[0],x:-f.ankles[0].x}];f.pitches=[f.pitches[1],f.pitches[0]];}
 const pose=openJumpArms(jumpPose(f,v(0,0,0),{yaw:20,pitch:13,viewBox:'-95 -65 575 435'}));pose.boxes=[{id:'crossing-box',center:v(0,0,0),width:.68,depth:.68,height:.32}];return pose;
},[{phase:0,label:'箱侧准备'},{phase:.60/11.2,label:'侧向蹬离地面'},{phase:.90/11.2,label:'越向箱顶'},{phase:1.40/11.2,label:'箱顶缓冲'},{phase:3.45/11.2,label:'另一侧先下一脚'},{phase:4.75/11.2,label:'双脚走下完成越箱'},{phase:.50,label:'反向准备'}],11200);

export const starJumpStudy=study('star-jump','Star Jump','星形跳','双脚窄距起跳，只有腾空时双臂和双腿向外展开成星形；落地前收回，双脚窄距接地缓冲。',phase=>{
 const p=norm(phase),t=p*2.30,f=verticalFrame(p,'tuck');
 // Keep the established vertical launch, but replace tuck with an airborne star.
 const a=flatFeet(),take=plant(frame(v(0,.995,.015),a,.055,2.12,.27),a,[-.48,-.48]),land=plant(frame(v(0,.915,.015),a,.16,.75,.60),a,[-.12,-.12]);
 let spread=0;
 if(t>=.59&&t<1.23){const q=frac(t,.59,1.23),air=contactFlight(take,land,q,.64,.025);Object.assign(f,air);spread=Math.sin(Math.PI*q)**2;for(const i of [0,1] as const){f.ankles[i].x+=(i===0?-1:1)*.34*spread;f.ankles[i].y+=.11*spread;}}
 const pose=openJumpArms(jumpPose(f,v(0,0,0),{yaw:-12,pitch:10,viewBox:'-70 -70 510 440'}));
 if(spread>0){for(const [side,sign] of [['left',-1],['right',1]] as const){const sh=pose.joints[`${side}Shoulder`],old=unit(sub(pose.joints[`${side}Elbow`],sh)),target=unit(v(sign*.82,.57,.03)),upper=unit(blend(old,target,spread)),el=add(sh,mul(upper,BODY.upperArm));const lower=unit(blend(unit(sub(pose.joints[`${side}Wrist`],pose.joints[`${side}Elbow`])),target,spread));pose.joints[`${side}Elbow`]=el;pose.joints[`${side}Wrist`]=add(el,mul(lower,BODY.forearm));}}
 return pose;
},[{phase:0,label:'窄距准备'},{phase:.36/2.3,label:'预蹲摆臂'},{phase:.59/2.3,label:'双脚起跳'},{phase:.91/2.3,label:'空中展开星形'},{phase:1.23/2.3,label:'收腿窄距接地'},{phase:1.43/2.3,label:'屈髋屈膝缓冲'}],2300);

function singleTurnFrame(p:number):JumpFrame {
 const f=quarterFrame(p),h=f.heading??0;f.ankles[0]=add(f.ankles[0],turn(v(.182,0,0),h));f.ankles[1]=add(f.hip,turn(v(.15,-.49,-.20),h));f.pitches[1]=.22;return f;
}
export const singleQuarterTurnHopStudy=study('single-leg-quarter-turn-hop','Single-leg Quarter-turn Hop','单腿90度转体跳','同一只脚蹬地，离地后身体和支撑脚一起转90度，同脚落地缓冲定住；下一跳在空中转回，另一腿始终悬空。',phase=>{
 const p=norm(phase),half=p<.5?0:1,t=(p*2-half)*1.85,f=singleTurnFrame(p);
 if(t>=.51&&t<.99){const q=frac(t,.51,.99);f.ankles[0]=flightAnkleEdge(a=>singleTurnFrame((half+(.51+.48*a)/1.85)/2).ankles[0],q,.48);}
 return openJumpArms(jumpPose(f,v(0,0,0),{yaw:-35,pitch:10,viewBox:'-35 -35 430 400'}));
},[{phase:0,label:'单脚准备'},{phase:.51/3.7,label:'同脚蹬出'},{phase:.75/3.7,label:'空中转90度'},{phase:.99/3.7,label:'同脚接地'},{phase:1.70/3.7,label:'单脚定住'},{phase:2.60/3.7,label:'空中转回'}],3700);
export const specialPlyometric320Studies=[lateralBoxJumpOverStudy,starJumpStudy,singleQuarterTurnHopStudy] as const;
