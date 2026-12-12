import { add, blend, dot, mul, sub, unit, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { study } from './expansion-common.js';
import { frame, hermite, hermitePoint, jumpPose, norm, smooth, turn } from './plyometric-common.js';
import { openJumpArms } from './plyometric320-common.js';
import { rod } from './machine-common.js';

type Style='run'|'shuffle'|'turn';
type Station={point:Vec3;heading:number;style:Style};
type Course={stations:Station[];rotation:number;seconds:number;cones:Vec3[]};
const station=(x:number,z:number,heading:number,style:Style='run'):Station=>({point:v(x,0,z),heading,style});
const tStations:Station[]=[station(0,0,0)];
function travel(list:Station[],x:number,z:number,n:number,heading:number,style:Style='run'){
 const start=list[list.length-1].point;for(let i=1;i<=n;i++)list.push(station(start.x+(x-start.x)*i/n,start.z+(z-start.z)*i/n,heading,style));
}
function hold(list:Station[],n=2){const last=list[list.length-1];for(let i=0;i<n;i++)list.push({...last,style:'turn'});}
function pivot(list:Station[],heading:number,n=4){const last=list[list.length-1];for(let i=1;i<=n;i++)list.push({...last,heading:last.heading+(heading-last.heading)*i/n,style:'turn'});}
travel(tStations,0,2.88,8,0);hold(tStations,1);travel(tStations,-1.44,2.88,8,0,'shuffle');hold(tStations,1);travel(tStations,1.44,2.88,16,0,'shuffle');hold(tStations,1);travel(tStations,0,2.88,8,0,'shuffle');hold(tStations,1);travel(tStations,0,0,8,0);hold(tStations,1);
// Keep the final recovery step so left/right support and arm swing close over an even cycle.
const shuttleStations:Station[]=[station(0,0,Math.PI/2)];
travel(shuttleStations,4.572,0,12,Math.PI/2);pivot(shuttleStations,Math.PI*1.5,4);travel(shuttleStations,-4.572,0,24,Math.PI*1.5);pivot(shuttleStations,Math.PI*2.5,4);travel(shuttleStations,0,0,12,Math.PI*2.5);shuttleStations.pop();
const zigStations:Station[]=[station(0,0,-Math.PI/4)];
travel(zigStations,-1.2,1.2,4,-Math.PI/4);pivot(zigStations,Math.PI/4,2);travel(zigStations,1.2,3.6,8,Math.PI/4);pivot(zigStations,-Math.PI/4,2);travel(zigStations,-1.2,6,8,-Math.PI/4);pivot(zigStations,Math.PI*.75,4);travel(zigStations,1.2,3.6,8,Math.PI*.75);pivot(zigStations,Math.PI*1.25,2);travel(zigStations,-1.2,1.2,8,Math.PI*1.25);pivot(zigStations,Math.PI*.75,2);travel(zigStations,0,0,4,Math.PI*.75);pivot(zigStations,Math.PI*1.75,4);zigStations.pop();
const courses:Record<'t'|'shuttle'|'zigzag',Course>={
 t:{stations:tStations,rotation:0,seconds:tStations.length*.25,cones:[v(0,0,-.55),v(0,0,3.43),v(-1.99,0,2.88),v(1.99,0,2.88)]},
 shuttle:{stations:shuttleStations,rotation:2*Math.PI,seconds:shuttleStations.length*.26,cones:[v(-4.572,0,.65),v(0,0,.65),v(4.572,0,.65)]},
 zigzag:{stations:zigStations,rotation:2*Math.PI,seconds:zigStations.length*.25,cones:[v(0,0,-.65),v(-1.8,0,1.2),v(1.8,0,3.6),v(-1.8,0,6)]},
};
/** Monotone node tangents stop at planted turns rather than overshooting a cone. */
function tangent(previous:Vec3,current:Vec3,next:Vec3):Vec3 {
 const a=sub(current,previous),b=sub(next,current),component=(x:number,y:number)=>x*y<=0?0:Math.sign(x)*Math.min(Math.abs(x+y)/2,2*Math.abs(x),2*Math.abs(y));return v(component(a.x,b.x),0,component(a.z,b.z));
}
export function cone320Pose(phase:number,kind:'t'|'shuttle'|'zigzag'){
 const config=courses[kind],steps=config.stations,n=steps.length,p=norm(phase),clock=p*n,index=Math.min(n-1,Math.floor(clock)),q=clock-index,dt=config.seconds/n;
 const node=(i:number)=>{const cycle=Math.floor(i/n),a=steps[((i%n)+n)%n];return {...a,heading:a.heading+cycle*config.rotation};};
 const a=node(index),b=node(index+1),center=hermitePoint(a.point,b.point,tangent(node(index-1).point,a.point,b.point),tangent(a.point,b.point,node(index+2).point),q,1),heading=a.heading+(b.heading-a.heading)*smooth(q);
 const landing=(i:number)=>{const item=node(i),side=((i%2)+2)%2,half=item.style==='shuffle'?.20:.16;const direction=sub(node(i+1).point,node(i-1).point),ahead=item.style==='run'&&Math.hypot(direction.x,direction.z)>1e-8?mul(unit(direction),.10):v(0,0,0);return add(add(item.point,turn(v(side===0?-half:half,.07,0),item.heading)),ahead);};
 const feet:[Vec3,Vec3]=[v(0,0,0),v(0,0,0)],headings:[number,number]=[0,0];
 for(const side of [0,1] as const){const last=index-(((index%2)+2)%2===side?0:1),origin=node(last),next=node(last+2),elapsed=clock-last,stance=origin.style==='run'&&node(last+1).style!=='turn'?.78:1;
  if(elapsed<=stance){feet[side]=landing(last);headings[side]=origin.heading;}
  else {const u=(elapsed-stance)/(2-stance);feet[side]=blend(landing(last),landing(last+2),smooth(u));feet[side].y+=.15*Math.sin(Math.PI*u)**2;headings[side]=origin.heading+(next.heading-origin.heading)*smooth(u);}
 }
 const running=a.style==='run',stance=running&&b.style!=='turn'?.78:1,air=(1-stance)*dt,startHeight=running?.82:.80,endHeight=b.style==='run'?.82:.80,incoming=node(index-1).style==='run'&&a.style!=='turn'?-9.81*.22*dt/2:0;
 const hipY=running?(q<stance?hermite(startHeight,endHeight,incoming,9.81*air/2,q/stance,stance*dt):endHeight+9.81*air*((q-stance)*dt)/2-9.81*((q-stance)*dt)**2/2):hermite(startHeight,endHeight,incoming,0,q,dt)+.015*Math.sin(Math.PI*q)**2;
 const f=frame(add(center,v(0,hipY,0)),feet,.14,.2,1.15);f.heading=heading;f.footHeadings=headings;const lead=.65*Math.tanh(3*dot(sub(feet[1],feet[0]),turn(v(0,0,1),heading)));f.arms=[.24+lead,.24-lead];
 const offset=v(center.x,0,center.z),pose=openJumpArms(jumpPose(f,offset,{yaw:kind==='shuttle'?20:-35,pitch:22,viewBox:'-80 -15 520 430'}));
 const point=(c:Vec3,x:number,y:number,z:number)=>sub(add(c,v(x,y,z)),offset);
 pose.apparatus={rods:config.cones.flatMap((c,i)=>[
  rod(`cone-${i}-base-x`,point(c,-.13,.01,0),point(c,.13,.01,0),.018),rod(`cone-${i}-base-z`,point(c,0,.01,-.13),point(c,0,.01,.13),.018),
  ...Array.from({length:8},(_,k)=>{const angle=k*Math.PI/4;return rod(`cone-${i}-side-${k}`,point(c,.11*Math.cos(angle),.02,.11*Math.sin(angle)),point(c,0,.30,0),.012);})
 ])};return pose;
}
export const coneTDrillStudy=study('cone-t-drill','Cone T-drill','T形变向跑','先向前跑到横线中点，保持朝前依次侧移到左端、右端、回中点，再后退跑回起点；侧移不交叉脚。图中为紧凑路线示意。',p=>cone320Pose(p,'t'),[{phase:0,label:'向前启动'},{phase:8/tStations.length,label:'前端制动'},{phase:17/tStations.length,label:'左端换向'},{phase:34/tStations.length,label:'右端换向'},{phase:43/tStations.length,label:'回中点后退'}],courses.t.seconds*1000);
export const proAgilityShuttleStudy=study('pro-agility-shuttle','5-10-5 Stepped-turn Route Drill','5–10–5 分步转向路线练习','从中线出发，依次跑 5 码、10 码、5 码。到两端先减速，再用几步转身，双手自然摆动，免触线。',p=>cone320Pose(p,'shuttle'),[{phase:0,label:'中线启动'},{phase:12/shuttleStations.length,label:'第一端制动'},{phase:16/shuttleStations.length,label:'转身横穿全程'},{phase:28/shuttleStations.length,label:'穿过中线'},{phase:40/shuttleStations.length,label:'另一端制动'},{phase:44/shuttleStations.length,label:'转回中线'}],courses.shuttle.seconds*1000);
export const coneZigzagCutStudy=study('cone-zigzag-cut','Cone Zigzag Cut','锥桶之字变向跑','沿交错锥桶斜向跑动，在转折处踏地制动、转髋再加速到下一锥；到末端分步转身，沿路线返回。',p=>cone320Pose(p,'zigzag'),[{phase:0,label:'斜向第一锥'},{phase:4/zigStations.length,label:'第一处植足变向'},{phase:14/zigStations.length,label:'第二处植足变向'},{phase:24/zigStations.length,label:'末端制动转回'},{phase:36/zigStations.length,label:'回程再次变向'}],courses.zigzag.seconds*1000);
export const cone320Studies=[coneTDrillStudy,proAgilityShuttleStudy,coneZigzagCutStudy] as const;
