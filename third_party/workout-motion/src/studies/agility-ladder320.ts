import { add, mul, sub, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { study } from './expansion-common.js';
import { frame, jumpPose, norm, smooth } from './plyometric-common.js';
import { openJumpArms } from './plyometric320-common.js';
import { rod } from './machine-common.js';

type Step={side:0|1;point:Vec3};
type Pattern='one'|'two'|'lateral'|'icky'|'straddle';
const step=(side:0|1,x:number,z:number):Step=>({side,point:v(x,.07,z)});
const patterns:Record<Pattern,{steps:Step[];advance:number;seconds:number;heading:number}>={
 one:{steps:[step(0,-.13,.20),step(1,.13,.70)],advance:1,seconds:.44,heading:0},
 two:{steps:[step(0,-.13,.20),step(1,.13,.20)],advance:.5,seconds:.40,heading:0},
 lateral:{steps:[step(0,-.06,.38),step(1,-.06,.12)],advance:.5,seconds:.46,heading:Math.PI/2},
 icky:{steps:[step(1,.13,.20),step(0,-.13,.20),step(1,.46,.20),step(0,-.13,.70),step(1,.13,.70),step(0,-.46,.70)],advance:1,seconds:1.32,heading:0},
 straddle:{steps:[step(0,-.13,.20),step(1,.13,.20),step(0,-.46,.20),step(1,.46,.20)],advance:.5,seconds:.88,heading:0},
};
function spline(a:number,b:number,c:number,d:number,q:number){return .5*((2*b)+(-a+c)*q+(2*a-5*b+4*c-d)*q*q+(-a+3*b-3*c+d)*q*q*q);}
export function ladder320Pose(phase:number,kind:Pattern){
 const config=patterns[kind],n=config.steps.length,p=norm(phase),clock=p*n,index=Math.min(n-1,Math.floor(clock)),q=clock-index;
 const event=(i:number):Step=>{const cycle=Math.floor(i/n),s=config.steps[((i%n)+n)%n];return {side:s.side,point:add(s.point,v(0,0,cycle*config.advance))};};
 const feetAt=(i:number):[Vec3,Vec3]=>{const feet:[Vec3,Vec3]=[v(0,0,0),v(0,0,0)];for(const side of [0,1] as const){for(let k=i-1;k>=i-n-1;k--){const s=event(k);if(s.side===side){feet[side]=s.point;break;}}}return feet;};
 const center=(i:number)=>mul(add(...feetAt(i)),.5),a=center(index-1),b=center(index),c=center(index+1),d=center(index+2),from=feetAt(index),to=event(index),feet:[Vec3,Vec3]=[{...from[0]},{...from[1]}];
 feet[to.side]=add(mul(from[to.side],1-smooth(q)),mul(to.point,smooth(q)));feet[to.side].y+=.105*Math.sin(Math.PI*q)**2;
 const hip=v(spline(a.x,b.x,c.x,d.x,q),.84-.015*Math.cos(2*Math.PI*q),spline(a.z,b.z,c.z,d.z,q)),f=frame(hip,feet,.12,.2,1.15);
 f.heading=config.heading;f.footHeadings=[config.heading,config.heading];f.arms=[.22+.43*Math.cos(Math.PI*clock),.22-.43*Math.cos(Math.PI*clock)];if(kind==='icky'){const lead=.43*Math.tanh(3*(feet[1].z-feet[0].z));f.arms=[.22+lead,.22-lead];}
 const initial=center(0),offset=v(initial.x,0,initial.z+config.advance*p),pose=openJumpArms(jumpPose(f,offset,{yaw:kind==='lateral'?-35:-30,pitch:24,viewBox:'-70 -10 510 430'}));
 const point=(x:number,z:number)=>sub(v(x,.004,z),offset);
 pose.apparatus={rods:[rod('ladder-left-rail',point(-.28,-8),point(-.28,8),.006),rod('ladder-right-rail',point(.28,-8),point(.28,8),.006),...Array.from({length:33},(_,i)=>{const j=i-16;return rod('ladder-rung-'+j,point(-.28,j*.5),point(.28,j*.5),.006);})]};
 return pose;
}
export const ladderOneInStudy=study('agility-ladder-one-in','Agility Ladder — One In','敏捷梯单脚入格','左右脚交替前进，每格只有一次落脚；承重脚保持固定，另一脚抬起跨过横档，镜头随步伐前进。',p=>ladder320Pose(p,'one'),[{phase:0,label:'右脚承重'},{phase:.25,label:'左脚跨向下一格'},{phase:.50,label:'左脚落入下一格'},{phase:.75,label:'右脚继续向前'}],440);
export const ladderTwoInStudy=study('agility-ladder-two-in','Agility Ladder — Two In','敏捷梯双脚依次入格','每格先左脚、再右脚依次落入，随后进入下一格；两脚不是同时跳入。',p=>ladder320Pose(p,'two'),[{phase:0,label:'上一格双脚'},{phase:.25,label:'左脚进入下一格'},{phase:.50,label:'左脚先落格内'},{phase:.75,label:'右脚跟进同格'}],400);
export const ladderLateralTwoInStudy=study('agility-ladder-lateral-two-in','Agility Ladder — Lateral Two In','敏捷梯侧向双脚入格','身体侧对梯子，先移靠前一脚、再收另一脚；每格双脚依次落入，脚不交叉。',p=>ladder320Pose(p,'lateral'),[{phase:0,label:'侧对梯子'},{phase:.25,label:'领先脚跨格'},{phase:.50,label:'领先脚着地'},{phase:.75,label:'后脚跟进'}],460);
export const ladderIckyShuffleStudy=study('agility-ladder-icky-shuffle','Agility Ladder — Icky Shuffle','敏捷梯Icky侧进步','每格两脚依次进入，再由一脚踏到侧外；下一格换向重复，呈现两内一外的左右摆进节奏。',p=>ladder320Pose(p,'icky'),[{phase:0,label:'左侧外脚承重'},{phase:1/6,label:'右脚先进入'},{phase:2/6,label:'左脚进入同格'},{phase:3/6,label:'右脚踏出侧外'},{phase:4/6,label:'左脚进入下一格'},{phase:5/6,label:'右脚进入同格'}],1320);
export const ladderInOutStudy=study('agility-ladder-in-in-out-out','Agility Ladder — In In Out Out','敏捷梯双进双出','先左、右两脚依次入格，再依次踏到梯子左右两侧；四拍完成后向前进入下一格，区别于两内一外步法。',p=>ladder320Pose(p,'straddle'),[{phase:0,label:'双脚在梯外'},{phase:.25,label:'左脚入格'},{phase:.50,label:'双脚入格'},{phase:.75,label:'左脚出到左侧'},{phase:.95,label:'右脚出到右侧'}],880);
export const ladder320Studies=[ladderOneInStudy,ladderTwoInStudy,ladderLateralTwoInStudy,ladderIckyShuffleStudy,ladderInOutStudy] as const;
