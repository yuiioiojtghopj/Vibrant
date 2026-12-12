import { v } from './rig.js';
import { study } from './expansion-common.js';
import { between, flatFeet, frame, hermite, jumpPose, norm, smooth } from './plyometric-common.js';
import { openJumpArms } from './plyometric320-common.js';
import { shortAcceleration340 } from './plyometric-transition340.js';
import { rod } from './machine-common.js';
import { blend } from './rig.js';
import type { Vec3 } from './rig.js';

const fallShift=.05+.855*Math.sin(.28),advance=1.60+fallShift;
export function fallingStart340Frame(phase:number){
 const p=norm(phase),t=p*2.80;let f;
 if(t<.75){const angle=.28*smooth(t/.75);f=frame(v(0,.07+.855*Math.cos(angle),.05+.855*Math.sin(angle)),flatFeet(v(0,0,.05)),angle,.25,.65);}
 else if(t<2.48){const s=t-.75;f=shortAcceleration340(s);f.hip.z+=fallShift;f.hip.y+=(.07+.855*Math.cos(.28)-.78)*(1-smooth(s/.32));for(const foot of f.ankles)foot.z=.05+(foot.z-.05)*(1+fallShift/1.60);}
 else {const a=frame(v(0,.925,1.65+fallShift),flatFeet(v(0,0,1.65+fallShift)),.025,.08,.25),b=frame(a.hip,a.ankles,0,.25,.65);f=between(a,b,(t-2.48)/.32);}
 return {f,offset:v(0,0,advance*p)};
}
export const fallingStartSprintStudy=study('falling-start-sprint','Falling Start Sprint','前倾启动加速','先保持躯干与支撑腿成整体，从脚踝向前倾斜；接着迈出第一步并连续加速，跑出短段后收步恢复，镜头随行。',p=>{
 const {f,offset}=fallingStart340Frame(p),out=openJumpArms(jumpPose(f,offset,{yaw:-64,pitch:12,viewBox:'10 0 430 375'}));
 out.apparatus={rods:Array.from({length:33},(_,i)=>rod('fall-track-'+(i-16),v(-.55,.003,(i-16)*advance/4-offset.z),v(-.4,.003,(i-16)*advance/4-offset.z),.003))};return out;
},[{phase:0,label:'站直准备'},{phase:.75/2.8,label:'从脚踝前倾启动'},{phase:1.15/2.8,label:'第一步落地'},{phase:1.47/2.8,label:'交替迈步加速'},{phase:2.03/2.8,label:'跑出加速段'},{phase:2.48/2.8,label:'收步恢复'}],2800);

export function wicketRun340Frame(phase:number){
 const p=norm(phase),clock=p*2,index=Math.floor(clock),q=clock-index,dt=.28,stance=.72,air=(1-stance)*dt,feet:[Vec3,Vec3]=[v(0,0,0),v(0,0,0)];
 for(const side of [0,1] as const){const last=index-(index%2===side?0:1),elapsed=clock-last,from=v(side===0?-.13:.13,.07,.52*last+.15),to=v(from.x,.07,from.z+1.04);if(elapsed<=stance)feet[side]=from;else {const u=(elapsed-stance)/(2-stance);feet[side]=blend(from,to,smooth(u));feet[side].y+=.35*Math.sin(Math.PI*u)**2;}}
 const y=q<stance?hermite(.85,.85,-9.81*air/2,9.81*air/2,q/stance,stance*dt):.85+9.81*air*((q-stance)*dt)/2-9.81*((q-stance)*dt)**2/2,f=frame(v(0,y,1.04*p),feet,.06,.25,1.10);f.arms=[.25-.60*Math.cos(Math.PI*clock),.25+.60*Math.cos(Math.PI*clock)];return {f,offset:v(0,0,1.04*p)};
}
export const wicketRunStudy=study('wicket-run','Wicket Run','微栏间跑','用交替跑步穿过低微栏，每个间隙只有一只脚落地；抬起摆动脚越栏、落在身体下方，保持连续节奏，区别于双脚连续跨栏跳。',p=>{
 const {f,offset}=wicketRun340Frame(p),out=openJumpArms(jumpPose(f,offset,{yaw:-64,pitch:15,viewBox:'-5 -5 460 385'}));out.apparatus={rods:Array.from({length:17},(_,i)=>{const z=(i-8)*.52-.11-offset.z;return [rod(`wicket-${i}-bar`,v(-.34,.06,z),v(.34,.06,z),.008),rod(`wicket-${i}-left`,v(-.34,.008,z),v(-.34,.06,z),.008),rod(`wicket-${i}-right`,v(.34,.008,z),v(.34,.06,z),.008),rod(`wicket-${i}-left-base`,v(-.34,.008,z-.07),v(-.34,.008,z+.07),.008),rod(`wicket-${i}-right-base`,v(.34,.008,z-.07),v(.34,.008,z+.07),.008)];}).flat()};return out;
},[{phase:0,label:'左脚在栏间接地'},{phase:.25,label:'右膝前摆越过微栏'},{phase:.42,label:'短暂腾空换脚'},{phase:.50,label:'下一间隙右脚接地'},{phase:.75,label:'左腿继续越栏'}],560);
export const runningSpeed340Studies=[fallingStartSprintStudy,wicketRunStudy] as const;
