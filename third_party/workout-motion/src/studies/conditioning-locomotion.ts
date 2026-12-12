import { add, bendJoint, blend, BODY, sub, unit, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { arm, body, SIDES, study } from './expansion-common.js';
import { foot } from './bodyweight-common.js';
import { accessoryPose } from './accessory-upper.js';
import { applyTorsoCurve } from './torso-curve.js';
import { frame, hermite, jumpPose, norm, smooth, turn } from './plyometric-common.js';
import { rod } from './machine-common.js';

export const cariocaStudy=study('carioca','Carioca','交叉侧步跑','面向前方横向移动，一脚依次从另一脚前方和后方交叉，胸廓随换步轻转；镜头跟随侧移。',p=>{
 const t=norm(p),stage=Math.min(3,Math.floor(t*4)),q=t*4-stage,targets=[v(.60,.07,.34),v(1,.07,0),v(1.40,.07,-.34),v(1.80,.07,0)],feet:[Vec3,Vec3]=[v(-.20,.07,-.34),v(.20,.07,0)];
 for(let i=0;i<=stage;i++){const side=i%2,to=targets[i];if(i<stage)feet[side]=to;else {feet[side]=blend(feet[side],to,smooth(q));feet[side].y+=.15*Math.sin(Math.PI*q)**2;if(stage%2===0)feet[side].z+=(stage===0?1:-1)*.32*Math.sin(Math.PI*q)**2;}}
 const rootX=(feet[0].x+feet[1].x)/2,offset=v(1.6*t,0,0),pose=accessoryPose(body(sub(v(rootX,.79,0),offset),unit(v(0,1,.06)),feet.map(f=>sub(f,offset)) as [Vec3,Vec3]));
 applyTorsoCurve(pose,{pelvisUp:unit(v(0,1,.06)),flexion:0,twist:.26*Math.sin(t*2*Math.PI)});
 for(const[i,[side,s]]of SIDES.entries()){foot(pose,side,sub(feet[i],offset));pose.joints[`${side}Knee`]=bendJoint(pose.joints[`${side}Hip`],pose.joints[`${side}Ankle`],BODY.thigh,BODY.shin,v(s,0,1));arm(pose.joints,side,add(pose.joints[`${side}Shoulder`],v(s*.16,-.12,.29)),v(s,-.4,.1));}pose.camera={yaw:12,pitch:12,viewBox:'-50 0 465 375'};return pose;
},[{phase:0,label:'侧向准备'},{phase:.25,label:'一脚从前方交叉'},{phase:.50,label:'另一脚侧迈'},{phase:.75,label:'一脚从后方交叉'}],2000);

function joggingFoot(q:number,side:number){const t=norm(q),stance=.42;if(t<stance)return v(side*.13,.07,.20-.80*t);const u=(t-stance)/(1-stance);return v(side*.13,.07+.14*Math.sin(Math.PI*u)**2,-.136-.464*u+.80*smooth(u));}
const runStart:[Vec3,Vec3]=[joggingFoot(0,-1),joggingFoot(.5,1)];

const runSeconds=2.8,turnSeconds=.9,ramp=.35,rate=3/(runSeconds-ramp),H=.85;
function runProgress(t:number){const A=(u:number)=>u/2-Math.sin(Math.PI*u)/(2*Math.PI);return t<ramp?rate*ramp*A(t/ramp):t>runSeconds-ramp?3-rate*ramp*A((runSeconds-t)/ramp):rate*(t-ramp/2);}
function timeAtProgress(q:number){if(q<=0)return 0;if(q>=3)return runSeconds;let lo=0,hi=runSeconds;for(let i=0;i<48;i++){const m=(lo+hi)/2;if(runProgress(m)<q)lo=m;else hi=m;}return (lo+hi)/2;}
const airs=Array.from({length:6},(_,i)=>({a:timeAtProgress(i*.5+.42),b:timeAtProgress(i*.5+.5)}));
function joggingHip(t:number){for(let i=0;i<airs.length;i++){const air=airs[i],before=i?airs[i-1]:undefined;if(t<air.a){const start=before?.b??0,seconds=air.a-start;return hermite(H,H,before?-9.81*(before.b-before.a)/2:0,9.81*(air.b-air.a)/2,(t-start)/seconds,seconds);}if(t<=air.b){const dt=t-air.a;return H+9.81*(air.b-air.a)*dt/2-9.81*dt*dt/2;}}return H;}

export const shuttleRunStudy=study('shuttle-run','Shuttle Run','折返跑','在两条标线之间小跑，接近端点时减速，以分步转身改变方向，再跑回另一端。',p=>{
 const t=norm(p),seconds=t*7.4,half=seconds<3.7?0:1,local=seconds-half*3.7,heading=half*Math.PI;let center:Vec3,feet:[Vec3,Vec3],yaw=heading,hipY=H,arms:[number,number];
 if(local<runSeconds){const q=runProgress(local),phase=norm(q),distance=.8*q,origin=half?2.4:0;center=v(0,hipY,origin+(half?-distance:distance));feet=[joggingFoot(phase,-1),joggingFoot(phase+.5,1)].map(a=>add(v(0,0,center.z),turn(a,heading))) as [Vec3,Vec3];hipY=joggingHip(local);arms=[-.55*Math.cos(phase*2*Math.PI),.55*Math.cos(phase*2*Math.PI)];}
 else {const q=(local-runSeconds)/turnSeconds,step=Math.min(2,Math.floor(q*3)),u=q*3-step,origin=half?0:2.4;center=v(0,hipY,origin);feet=runStart.map(f=>add(v(0,0,origin),turn(f,heading))) as [Vec3,Vec3];const target=[turn(runStart[1],Math.PI/2),turn(runStart[0],Math.PI),turn(runStart[1],Math.PI)],which=[1,0,1];for(let i=0;i<=step;i++){const side=which[i],dest=add(v(0,0,origin),turn(target[i],heading));if(i<step)feet[side]=dest;else{feet[side]=blend(feet[side],dest,smooth(u));feet[side].y+=.12*Math.sin(Math.PI*u)**2;if(step>0)feet[side]=add(feet[side],turn(v((step===1?.18:-.05)*Math.sin(Math.PI*u)**2,0,0),heading));}}yaw=heading+Math.PI*smooth(Math.min(1,q*1.5));hipY=hermite(H,H,-9.81*(airs[5].b-airs[5].a)/2,0,q,turnSeconds)-.08*Math.sin(Math.PI*q)**2;arms=[-.55,.55];}
 center.y=hipY;const f={...frame(center,feet,.06,.2,.85),heading:yaw,footHeadings:[yaw,yaw] as [number,number],arms};
 // Each planted shoe retains its world orientation until its own turn step.
 if(local>=runSeconds){const q=(local-runSeconds)/turnSeconds,step=Math.min(2,Math.floor(q*3)),u=q*3-step;f.footHeadings=[heading,heading];if(step===0)f.footHeadings[1]=heading+Math.PI/2*smooth(u);if(step===1){f.footHeadings[1]=heading+Math.PI/2;f.footHeadings[0]=heading+Math.PI*smooth(u);}if(step===2){f.footHeadings[1]=heading+Math.PI/2+Math.PI/2*smooth(u);f.footHeadings[0]=heading+Math.PI;}}
 const offset=v(0,0,center.z),pose=jumpPose(f,offset);for(const[side,s]of SIDES)pose.joints[`${side}Knee`]=bendJoint(pose.joints[`${side}Hip`],pose.joints[`${side}Ankle`],BODY.thigh,BODY.shin,turn(v(s,0,1),f.footHeadings![s===-1?0:1]));pose.apparatus={rods:[rod('near-line',v(-.60,.004,-offset.z-.35),v(.60,.004,-offset.z-.35),.004),rod('far-line',v(-.60,.004,2.75-offset.z),v(.60,.004,2.75-offset.z),.004)]};pose.camera={yaw:63,pitch:13,viewBox:'-115 -10 600 385'};return pose;
},[{phase:0,label:'朝第一端小跑'},{phase:2.8/7.4,label:'端点减速转身'},{phase:.50,label:'转向跑回'},{phase:6.5/7.4,label:'另一端分步转身'}],7400);
export const travelingConditioningStudies=[cariocaStudy,shuttleRunStudy] as const;
