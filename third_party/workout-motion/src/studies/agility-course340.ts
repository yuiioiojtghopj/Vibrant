import { add, blend, dot, mul, sub, unit, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { frame, hermite, hermitePoint, jumpPose, norm, smooth, turn } from './plyometric-common.js';
import { openJumpArms } from './plyometric320-common.js';
import { rod } from './machine-common.js';

export type Step340={point:Vec3;heading:number;style:'run'|'shuffle'|'turn'|'walk';dt:number;foot?:Vec3;swingForward?:number};
export type Course340={steps:Step340[];cones:Vec3[];rotation?:number;parity?:number};
export const station340=(x:number,z:number,heading=0,style:Step340['style']='run',dt=.28):Step340=>({point:v(x,0,z),heading,style,dt});
export function travel340(list:Step340[],x:number,z:number,n:number,heading:number,style:Step340['style']='run',dt=.28){const from=list[list.length-1].point;for(let i=1;i<=n;i++)list.push(station340(from.x+(x-from.x)*i/n,from.z+(z-from.z)*i/n,heading,style,dt));}
export function pivot340(list:Step340[],heading:number,n=4){const a=list[list.length-1];a.style='turn';for(let i=1;i<=n;i++)list.push(station340(a.point.x,a.point.z,a.heading+(heading-a.heading)*i/n,'turn',.28));}
export const courseDuration340=(c:Course340)=>c.steps.reduce((sum,s)=>sum+s.dt,0);

/** World-space landings define the step. All airborne centre travel is linear horizontally. */
export function course340Frame(phase:number,c:Course340){
 const n=c.steps.length,total=courseDuration340(c),t=norm(phase)*total;let index=0,start=0;while(index<n-1&&start+c.steps[index].dt<=t){start+=c.steps[index].dt;index++;}
 const node=(i:number)=>{const k=Math.floor(i/n),a=c.steps[((i%n)+n)%n];return {...a,heading:a.heading+k*(c.rotation??0)};},a=node(index),b=node(index+1),q=(t-start)/a.dt;
 const velocity=(i:number)=>{const before=node(i-1),at=node(i),after=node(i+1),u=mul(sub(at.point,before.point),1/before.dt),w=mul(sub(after.point,at.point),1/at.dt),component=(x:number,y:number)=>x*y<=0?0:Math.sign(x)*Math.min(Math.abs(x+y)/2,2*Math.abs(x),2*Math.abs(y));return v(component(u.x,w.x),0,component(u.z,w.z));};
 const duty=(i:number)=>node(i).style==='run'&&node(i+1).style==='run'?.78:1,stance=duty(index),air=(1-stance)*a.dt,va=velocity(index),vb=velocity(index+1),take=sub(b.point,mul(vb,air));
 const center=q<stance?hermitePoint(a.point,take,va,vb,q/stance,stance*a.dt):sub(b.point,mul(vb,(1-q)*a.dt));
 const sideAt=(i:number)=>((i+(c.parity??0))%2+2)%2;
 const landing=(i:number)=>{const item=node(i);if(item.foot)return item.foot;const direction=sub(node(i+1).point,node(i-1).point),ahead=item.style==='run'&&Math.hypot(direction.x,direction.z)>1e-8?mul(unit(direction),.08):v(0,0,0),half=item.style==='shuffle'?.22:.16;return add(add(item.point,turn(v(sideAt(i)===0?-half:half,.07,0),item.heading)),ahead);};
 const feet:[Vec3,Vec3]=[v(0,0,0),v(0,0,0)],headings:[number,number]=[0,0];
 for(const side of [0,1] as const){const last=index-(sideAt(index)===side?0:1),origin=node(last),next=node(last+2),elapsed=(last===index?0:origin.dt)+q*a.dt,planted=duty(last)*origin.dt,swing=origin.dt+node(last+1).dt-planted;
  if(elapsed<=planted){feet[side]=landing(last);headings[side]=origin.heading;}else {const u=(elapsed-planted)/swing;feet[side]=blend(landing(last),landing(last+2),smooth(u));feet[side].y+=(origin.style==='shuffle'?.10:.17)*Math.sin(Math.PI*u)**2;feet[side].z+=(next.swingForward??0)*Math.sin(Math.PI*u)**2;headings[side]=origin.heading+(next.heading-origin.heading)*smooth(u);}
 }
 const height=(s:Step340)=>s.style==='run'?.81:s.style==='walk'?.85:.77,previousAir=(1-duty(index-1))*node(index-1).dt;
 const y=q<stance?hermite(height(a),height(b),-9.81*previousAir/2,9.81*air/2,q/stance,stance*a.dt):height(b)+9.81*air*(q-stance)*a.dt/2-9.81*((q-stance)*a.dt)**2/2;
 const f=frame(add(center,v(0,y,0)),feet,a.style==='run'?.16:.08,.25,1.05);f.heading=a.heading+(b.heading-a.heading)*smooth(q);f.footHeadings=headings;
 // Opposite arm follows the actual front foot, including backward travel and gradual turns.
 const ahead=dot(sub(feet[0],feet[1]),turn(v(0,0,1),f.heading)),swing=.65*Math.tanh(ahead/.35);f.arms=[.25-swing,.25+swing];
 f.lean=(a.style==='run'?.16:.08)+((b.style==='run'?.16:.08)-(a.style==='run'?.16:.08))*smooth(q);
 return {f,offset:v(center.x,0,center.z),index,q,total};
}
export function course340Pose(phase:number,c:Course340){
 const {f,offset}=course340Frame(phase,c),pose=openJumpArms(jumpPose(f,offset,{yaw:-38,pitch:22,viewBox:'-65 -20 510 440'}));
 const point=(center:Vec3,x:number,y:number,z:number)=>sub(add(center,v(x,y,z)),offset);
 pose.apparatus={rods:c.cones.flatMap((center,i)=>[rod(`cone-${i}-base-x`,point(center,-.13,.01,0),point(center,.13,.01,0),.018),rod(`cone-${i}-base-z`,point(center,0,.01,-.13),point(center,0,.01,.13),.018),...Array.from({length:8},(_,k)=>{const angle=k*Math.PI/4;return rod(`cone-${i}-side-${k}`,point(center,.11*Math.cos(angle),.02,.11*Math.sin(angle)),point(center,0,.30,0),.012);})])};return pose;
}
