import { v } from './rig.js';
import { study } from './expansion-common.js';
import { course340Pose, courseDuration340, pivot340, station340, travel340 } from './agility-course340.js';
import type { Course340, Step340 } from './agility-course340.js';

function nearbyAngle(h:number,previous:number){while(h-previous>Math.PI)h-=2*Math.PI;while(h-previous< -Math.PI)h+=2*Math.PI;return h;}
function arc(list:Step340[],x:number,z:number,r:number,a:number,b:number,n:number){for(let i=1;i<=n;i++){const angle=a+(b-a)*i/n,raw=b>a?-angle:Math.PI-angle,h=nearbyAngle(raw,list[list.length-1].heading);list.push(station340(x+r*Math.cos(angle),z+r*Math.sin(angle),h,'run',.25));}}
const l=[station340(0,0,0,'run',.28)];
travel340(l,0,1.90,6,0);pivot340(l,Math.PI,4);travel340(l,0,0,6,Math.PI);pivot340(l,2*Math.PI,4);
// Second outward run bends outside the middle cone, loops the end cone, then returns inside.
travel340(l,-.70,1.90,7,2*Math.PI-.20);travel340(l,-.70,2.60,3,2*Math.PI);
arc(l,0,2.60,.70,Math.PI,Math.PI/2,5);travel340(l,2.60,3.30,9,2.5*Math.PI);
arc(l,2.60,2.60,.70,Math.PI/2,-Math.PI/2,10);travel340(l,.70,1.90,7,3.5*Math.PI);
arc(l,.70,1.20,.70,Math.PI/2,Math.PI,5);travel340(l,0,0,4,3*Math.PI);pivot340(l,4*Math.PI,4);
if(l.length%2)l.push(station340(0,0,4*Math.PI,'turn',.35));
export const threeConeCourse340:Course340={steps:l,rotation:4*Math.PI,cones:[v(0,0,-.65),v(0,0,2.60),v(2.60,0,2.60)]};
function atStep(steps:Step340[],n:number){return steps.slice(0,n).reduce((s,a)=>s+a.dt,0)/steps.reduce((s,a)=>s+a.dt,0);}
export const threeConeLDrillStudy=study('three-cone-l-drill','Three-cone L Drill','三锥L形绕跑','三锥固定成L形。先跑到中间锥前并折返起点，再向外绕过中间锥、环绕端锥、从中间锥内侧返回。图为缩放的步法路线示意，不包含计时测试的触线要求。',p=>course340Pose(p,threeConeCourse340),[{phase:0,label:'第一段向前跑'},{phase:atStep(l,6),label:'中间锥前制动折返'},{phase:atStep(l,20),label:'回到起点再次出发'},{phase:atStep(l,34),label:'从外侧绕过中间锥'},{phase:atStep(l,48),label:'连续绕过端锥'},{phase:atStep(l,62),label:'从内侧转回起点'}],courseDuration340(threeConeCourse340)*1000);

const eight:Step340[]=[];let previous=Math.atan2(1.75,1.80);
for(let i=0;i<48;i++){const angle=2*Math.PI*i/48,h=nearbyAngle(Math.atan2(1.75*Math.cos(angle),1.8*Math.cos(2*angle)),previous);eight.push(station340(1.75*Math.sin(angle),.90*Math.sin(2*angle),h,'run',.23));previous=h;}
export const figureEightCourse340:Course340={steps:eight,cones:[v(-1.12,0,0),v(1.12,0,0)]};
export const figureEightConeRunStudy=study('figure-eight-cone-run','Figure-eight Cone Run','双锥8字绕跑','围绕两个固定锥桶连续跑出8字，穿过中部后切换弯道方向；身体逐步随路径转向，左右脚交替承重，不在过中线时突然镜像或转身。',p=>course340Pose(p,figureEightCourse340),[{phase:0,label:'从两锥中间跑出'},{phase:.25,label:'绕过右侧锥桶'},{phase:.50,label:'穿越中部交叉点'},{phase:.75,label:'绕过左侧锥桶'}],courseDuration340(figureEightCourse340)*1000);
export const curveAgility340Studies=[threeConeLDrillStudy,figureEightConeRunStudy] as const;
