import { add, blend, mul, sub, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { study } from './expansion-common.js';
import { absorb, between, flatFeet, flightVelocity, frac, frame, hermitePoint, jumpPose, launch, norm, plant, smooth } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
import { chairSitToStandStudy } from './foundation-standing.js';
import { dropFrame } from './plyometric-advanced.js';
import { contactFlight, openJumpArms } from './plyometric320-common.js';

function seatedFrame(p:number,arms=.25):JumpFrame {
 const pose=chairSitToStandStudy.pose(p),j=pose.joints,hips=mul(add(j.leftHip,j.rightHip),.5),shoulders=mul(add(j.leftShoulder,j.rightShoulder),.5),up=sub(shoulders,hips);
 return frame(hips,[j.leftAnkle,j.rightAnkle],Math.atan2(up.z,up.y),arms,.4);
}
export const seatedVerticalJumpStudy=study('seated-vertical-jump','Seated Vertical Jump','坐姿起跳','先坐稳在固定低凳上，再以前倾和摆臂配合双脚蹬地，向上腾空；落地缓冲后控制坐回，不从站姿反向预蹲冒充坐姿起跳。',phase=>{
 const t=norm(phase)*3.6,flats=flatFeet(v(0,0,.43)),low=seatedFrame(.44/3,-.45),take=plant(frame(v(0,.995,.445),flats,.04,2.0,.3),flats,[-.48,-.48]),land=plant(frame(v(0,.915,.445),flats,.15,.65,.6),flats,[-.12,-.12]),bottom=frame(v(0,.71,.30),flats,.34,.2,.6),stand=seatedFrame(.44),velocity=flightVelocity(take,land,.50);let f:JumpFrame;
 if(t<.22)f=seatedFrame(0);
 else if(t<.64)f=seatedFrame((.44/3)*smooth(frac(t,.22,.64)),.25-.70*smooth(frac(t,.22,.64)));
 else if(t<.96)f=launch(low,take,frac(t,.64,.96),.32,velocity,flats);
 else if(t<1.46)f=contactFlight(take,land,frac(t,.96,1.46),.50,.09);
 else if(t<1.66)f=absorb(land,bottom,frac(t,1.46,1.66),.20,add(velocity,v(0,-9.81*.50,0)),flats);
 else if(t<2.10)f=between(bottom,stand,frac(t,1.66,2.10));
 else if(t<3.35)f=seatedFrame(.44*(1-smooth(frac(t,2.10,3.35))));
 else f=seatedFrame(0);
 const pose=jumpPose(f,v(0,0,0),{yaw:-60,pitch:11,viewBox:'100 15 265 335'});
 pose.boxes=[{id:'jump-seat',center:v(0,0,-.11),width:.48,depth:.42,height:.48}];return openJumpArms(pose);
},[{phase:0,label:'坐稳停顿'},{phase:.64/3.6,label:'前倾准备蹬出'},{phase:.96/3.6,label:'双脚离地'},{phase:1.21/3.6,label:'垂直腾空'},{phase:1.66/3.6,label:'双脚落地缓冲'},{phase:3.35/3.6,label:'控制坐回'}],3600);

function step(a:JumpFrame,b:JumpFrame,q:number,moving:0|1):JumpFrame{
 const f=between(a,b,q),support=moving===0?1:0;f.ankles[moving]=blend(a.ankles[moving],b.ankles[moving],smooth(q));f.ankles[moving].y+=.13*Math.sin(Math.PI*q)**2;f.ankles[support]=a.ankles[support];return f;
}
function smoothDrop(t:number):JumpFrame {
 if(t<.8||t>=1.24)return dropFrame(t/5.9,true);
 const a=dropFrame(.8/5.9,true),b=dropFrame(1.02/5.9,true),c=dropFrame(1.24/5.9,true),velocity=flightVelocity(b,c,.22);
 if(t<1.02){const f=dropFrame(t/5.9,true);f.hip=hermitePoint(a.hip,b.hip,v(0,0,0),velocity,(t-.8)/.22,.22);return f;}
 return contactFlight(b,c,(t-1.02)/.22,.22,0);
}
/** A genuine horizontal rebound, followed by separate grounded recovery steps. */
export const depthBroadJumpStudy=study('depth-broad-jump','Depth Broad Jump','下落反弹远跳','从低台迈下，双脚接地后短暂缓冲，立即向前远跳；再次落地停稳，再逐步退回并上台复位。',phase=>{
 const t=norm(phase)*8.1,floor=flatFeet(v(0,0,.25)),far=flatFeet(v(0,0,1.18)),low=frame(v(0,.71,.26),floor,.38,.1,.65),take=plant(frame(v(0,.995,.35),floor,.055,1.95,.30),floor,[-.48,-.48]),land=plant(frame(v(0,.915,1.15),far,.16,.65,.6),far,[-.12,-.12]),bottom=frame(v(0,.64,1.10),far,.38,.15,.6),stand=frame(v(0,.925,1.15),far),velocity=flightVelocity(take,land,.54);let f:JumpFrame;
 if(t<1.36)f=smoothDrop(t);
 else if(t<1.54)f=launch(low,take,frac(t,1.36,1.54),.18,velocity,floor);
 else if(t<2.08)f=contactFlight(take,land,frac(t,1.54,2.08),.54,.09);
 else if(t<2.28)f=absorb(land,bottom,frac(t,2.08,2.28),.20,add(velocity,v(0,-9.81*.54,0)),far);
 else if(t<2.83)f=between(bottom,stand,frac(t,2.28,2.83));
 else if(t<3.03)f=stand;
 else if(t<4.83){const local=(t-3.03)/.45,index=Math.min(3,Math.floor(local)),q=local-index;let previous=stand;f=stand;for(let i=0;i<=index;i++){const feet:[Vec3,Vec3]=[{...previous.ankles[0]},{...previous.ankles[1]}],moving=(i%2) as 0|1;feet[moving]=v(moving? .17:-.17,.07,i<2?.72:.25);const center=mul(add(feet[0],feet[1]),.5),next=i===3?frame(v(0,.925,.25),feet):frame(v(0,.86,center.z-.03),feet,.05,.20,.5);if(i===index)f=step(previous,next,q,moving);previous=next;}}
 else f=dropFrame(Math.min(5.89,3.04+t-4.83)/5.9,true);
 const pose=jumpPose(f,v(0,0,0),{yaw:-65,pitch:10,viewBox:'40 5 400 350'});pose.boxes=[{id:'drop-platform',center:v(0,0,-.48),width:.66,depth:.54,height:.25}];return openJumpArms(pose);
},[{phase:0,label:'低台准备'},{phase:1.02/8.1,label:'迈下离台'},{phase:1.24/8.1,label:'第一次接地'},{phase:1.54/8.1,label:'向前反弹离地'},{phase:1.81/8.1,label:'水平腾空'},{phase:2.28/8.1,label:'远处落地定住'},{phase:4.83/8.1,label:'退回台前'}],8100);
export const platformPlyometric320Studies=[seatedVerticalJumpStudy,depthBroadJumpStudy] as const;
