import { add, blend, dot, length, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { body, SIDES, study, Z } from './expansion-common.js';
import { accessoryPose } from './accessory-upper.js';
import { grip, rod } from './machine-common.js';
import { norm } from './plyometric-common.js';

/** Fixed material length; the amplitude is solved, not a stretching rope. */
function waveRope(start:Vec3,end:Vec3,phase:number){
 const nodes=(a:number)=>Array.from({length:65},(_,i)=>{const u=i/64,p=blend(start,end,u),envelope=Math.sin(Math.PI*u);return add(p,v(0,a*envelope*(.52+.48*Math.sin(4*Math.PI*u-phase)),0));});
 const measure=(a:number)=>{const points=nodes(a);return points.slice(1).reduce((sum,p,i)=>sum+length(sub(p,points[i])),0);};let lo=0,hi=4;for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(measure(mid)>3.4)hi=mid;else lo=mid;}return nodes((lo+hi)/2);
}
function ropePose(p:number,slam:boolean):StudyPose {
 const t=norm(p),a=(1-Math.cos(2*Math.PI*t))/2,hipY=slam?.78+.13*a:.82+.018*Math.cos(4*Math.PI*t),pose=accessoryPose(body(v(0,hipY,-.08),v(0,Math.cos(.14),Math.sin(.14)),[v(-.25,.07,0),v(.25,.07,0)])),rods=[];
 for(const[side,s]of SIDES){const h=slam?.78+.94*a:1.03+s*.22*Math.sin(2*Math.PI*t),center=v(s*.40,h,.29);
  grip(pose,side,center,Z,v(s,-.4,-.2));
  const forearm=unit(sub(center,pose.joints[`${side}Elbow`]));
  const axis=unit(sub(Z,mul(forearm,dot(forearm,Z)))),exit=add(center,mul(axis,.14));
  pose.handholds![side]!.axis=axis;
  rods.push(rod(side+'-rope-grip',add(center,mul(axis,-.064)),exit,.022));
  const nodes=waveRope(exit,v(s*.40,.03,2.7),2*Math.PI*t+(slam?0:s*Math.PI/2));for(let i=0;i<64;i++)rods.push(rod(side+'-wave-'+i,nodes[i],nodes[i+1],.022));}
 rods.push(rod('anchor',v(-.55,.03,2.7),v(.55,.03,2.7),.03));pose.apparatus={rods};pose.camera={yaw:66,pitch:15,viewBox:'-195 60 425 325'};return pose;
}
export const battleRopeAlternatingWavesStudy=study('battle-rope-alternating-waves','Battle Rope Alternating Waves','交替波浪绳','保持半蹲站稳，两手反向交替上下甩绳，波浪沿两条定长绳传向固定端。',p=>ropePose(p,false),[{phase:0,label:'半蹲握绳'},{phase:.25,label:'左手低、右手高'},{phase:.5,label:'两手交换高度'},{phase:.75,label:'左手高、右手低'}],1400);
export const battleRopeSlamsStudy=study('battle-rope-slams','Battle Rope Slams','双手砸绳','双手同步抬高两条绳，配合屈髋屈膝向下砸绳，再重新伸展抬起。',p=>ropePose(p,true),[{phase:0,label:'屈髋膝向下砸绳'},{phase:.25,label:'双手同步抬起'},{phase:.5,label:'双手高位'},{phase:.75,label:'同步下砸'}],1800);
export const ropeConditioningStudies=[battleRopeAlternatingWavesStudy,battleRopeSlamsStudy] as const;
