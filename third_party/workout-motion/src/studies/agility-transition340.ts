import { v } from './rig.js';
import { study } from './expansion-common.js';
import { course340Pose, courseDuration340, pivot340, station340, travel340 } from './agility-course340.js';
import type { Course340, Step340 } from './agility-course340.js';

const phaseAt=(steps:Step340[],n:number)=>steps.slice(0,n).reduce((s,a)=>s+a.dt,0)/steps.reduce((s,a)=>s+a.dt,0);
function close(steps:Step340[]){const a=steps[0];steps.push({...a,style:'turn',dt:.45});if(steps.length%2)steps.push({...a,style:'turn',dt:.40});return steps;}
const decel=[station340(0,0,0,'run',.38)];
for(const [z,dt] of [[.24,.32],[.58,.29],[1.02,.27],[1.52,.25],[2,.27],[2.36,.31],[2.60,.37],[2.74,.45]])decel.push(station340(0,z,0,'run',dt));
decel.push(station340(0,2.82,0,'turn',.48),station340(0,2.82,0,'turn',.48));travel340(decel,0,0,12,0,'walk',.42);close(decel);
export const sprintDecelCourse340:Course340={steps:decel,cones:[v(-.65,0,0),v(-.65,0,2.82)]};
export const sprintToDecelerationStudy=study('sprint-to-deceleration','Sprint to Deceleration','加速跑后制动','先用逐渐加快的交替步加速，再缩短步幅、延长接地时间，降低重心并停稳；随后慢步退回起点复位。',p=>course340Pose(p,sprintDecelCourse340),[{phase:0,label:'开始加速'},{phase:phaseAt(decel,3),label:'连续交替跑步'},{phase:phaseAt(decel,6),label:'缩短步幅制动'},{phase:phaseAt(decel,10),label:'低重心停稳'},{phase:phaseAt(decel,17),label:'慢步退回复位'}],courseDuration340(sprintDecelCourse340)*1000);

const shuffle=[station340(0,0,0,'shuffle',.26)];travel340(shuffle,1.60,0,10,0,'shuffle',.26);pivot340(shuffle,Math.PI/2,4);travel340(shuffle,4,0,6,Math.PI/2,'run',.26);shuffle.push(station340(4,0,Math.PI/2,'turn',.45));travel340(shuffle,0,0,16,Math.PI/2,'walk',.38);pivot340(shuffle,0,4);close(shuffle);
export const shuffleSprintCourse340:Course340={steps:shuffle,parity:1,cones:[v(0,0,.70),v(1.60,0,.70),v(4,0,.70)]};
export const lateralShuffleToSprintStudy=study('lateral-shuffle-to-sprint','Lateral Shuffle to Sprint','侧向滑步接加速','面朝前侧向滑步，双脚保持不交叉；到标志处踏地分步转髋，朝侧方跑出方向加速，再慢步回到起点。',p=>course340Pose(p,shuffleSprintCourse340),[{phase:0,label:'低姿态开始侧滑'},{phase:phaseAt(shuffle,5),label:'并步侧移不交叉'},{phase:phaseAt(shuffle,10),label:'踏地转髋'},{phase:phaseAt(shuffle,14),label:'转入前跑加速'},{phase:phaseAt(shuffle,21),label:'结束跑出段'}],courseDuration340(shuffleSprintCourse340)*1000);

const back=[station340(0,0,0,'run',.33)];travel340(back,0,-1.60,5,0,'run',.32);back.push(station340(0,-1.66,0,'turn',.36),station340(0,-1.66,0,'turn',.32));travel340(back,0,1.54,8,0,'run',.27);back.push(station340(0,1.60,0,'turn',.40));travel340(back,0,0,8,0,'walk',.4);close(back);
export const backpedalSprintCourse340:Course340={steps:back,cones:[v(-.65,0,-1.66),v(-.65,0,1.60)]};
export const backpedalToSprintStudy=study('backpedal-to-sprint','Backpedal to Sprint','后退跑接前冲','始终朝同一方向，先交替后退跑，再降低重心踏地制动，直接朝正前方加速；改变的是速度方向，身体不转身。结束后慢步退回复位。',p=>course340Pose(p,backpedalSprintCourse340),[{phase:0,label:'朝前观察后退跑'},{phase:phaseAt(back,6),label:'后退末步制动'},{phase:phaseAt(back,7),label:'保持朝向向前蹬出'},{phase:phaseAt(back,11),label:'连续前冲加速'},{phase:phaseAt(back,16),label:'跑出后收步'}],courseDuration340(backpedalSprintCourse340)*1000);

const cross=[station340(0,0,0,'turn',.40),{...station340(.16,0,1.0,'turn',.30),foot:v(.35,.07,.22),swingForward:.10},station340(.48,0,Math.PI/3,'turn',.30),station340(.70,0,Math.PI/2,'run',.32)];
travel340(cross,2.8,0,6,Math.PI/2,'run',.27);cross.push(station340(2.85,0,Math.PI/2,'turn',.45));travel340(cross,0,0,12,Math.PI/2,'walk',.40);pivot340(cross,0,4);close(cross);
export const crossoverStartCourse340:Course340={steps:cross,parity:1,cones:[v(0,0,-.65),v(2.85,0,-.65)]};
export const crossoverStepStartStudy=study('crossover-step-start','Crossover Step Start','交叉步启动','从低姿态站位开始，右脚支撑、左腿从身前交叉迈向右侧，再逐步转髋朝侧方跑出；只做一次交叉启动，随后是正常交替加速，慢步返回复位。',p=>course340Pose(p,crossoverStartCourse340),[{phase:0,label:'右脚支撑准备'},{phase:phaseAt(cross,1)/2,label:'左腿从身前交叉迈出'},{phase:phaseAt(cross,1),label:'交叉步接地'},{phase:phaseAt(cross,3),label:'转髋接前跑'},{phase:phaseAt(cross,6),label:'正常交替加速'}],courseDuration340(crossoverStartCourse340)*1000);
export const transitionAgility340Studies=[sprintToDecelerationStudy,lateralShuffleToSprintStudy,backpedalToSprintStudy,crossoverStepStartStudy] as const;
