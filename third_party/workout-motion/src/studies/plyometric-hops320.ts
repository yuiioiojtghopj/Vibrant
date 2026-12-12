import { add, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { study } from './expansion-common.js';
import { ballistic, between, flatFeet, flightVelocity, frame, hermitePoint, jumpPose, norm, plant } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
import { rod } from './machine-common.js';
import { openJumpArms } from './plyometric320-common.js';

interface HopCourse { points: readonly Vec3[]; advance: Vec3; air: number; ground: number; dip: number; tuck: number }
const lineSide:HopCourse={points:[v(-.22,0,0),v(.22,0,0)],advance:v(0,0,0),air:.34,ground:.22,dip:.85,tuck:.035};
const lineForward:HopCourse={...lineSide,points:[v(0,0,-.24),v(0,0,.24)]};
const forward:HopCourse={points:[v(0,0,0)],advance:v(0,0,.65),air:.46,ground:.30,dip:.76,tuck:.09};
const crossover:HopCourse={...forward,points:[v(-.19,0,0),v(.19,0,.60)],advance:v(0,0,1.20)};
const hurdles:HopCourse={...forward,advance:v(0,0,.72),air:.49,tuck:.16};
const lateralHurdle:HopCourse={...forward,points:[v(-.40,0,0),v(.40,0,0)],advance:v(0,0,0),air:.49,tuck:.16};

/** Each flight connects genuine same-foot contacts; camera travel is kept separate. */
export function singleHop320Frame(phase:number,course:HopCourse):{f:JumpFrame;offset:Vec3}{
 const p=norm(phase),n=course.points.length,index=Math.min(n-1,Math.floor(p*n)),q=p*n-index,total=course.air+course.ground,t=q*total;
 const at=(i:number)=>add(course.points[(i+n)%n],mul(course.advance,Math.floor(i/n)));
 const origin=at(index),previous=at(index-1),next=at(index+1),incoming=unit(sub(origin,previous)),outgoing=unit(sub(next,origin));
 const flats=flatFeet(add(origin,v(.17,0,0))),nextFlats=flatFeet(add(next,v(.17,0,0))),hip=(point:Vec3,y:number)=>add(point,v(course.points.every(p=>p.x===0)?-.012:.10,y,0));
 const land=plant(frame(hip(add(origin,mul(incoming,-.06)),.90),flats,.12,.62,.65),flats,[-.12,0]);
 const bottom=frame(hip(origin,course.dip),flats,.23,-.28,.55);
 const take=plant(frame(hip(add(origin,mul(outgoing,.12)),.98),flats,.055,1.25,.45),flats,[-.48,0]);
 const nextLand=plant(frame(hip(add(next,mul(outgoing,-.06)),.90),nextFlats,.12,.62,.65),nextFlats,[-.12,0]);
 const launchVelocity=flightVelocity(take,nextLand,course.air),previousLength=Math.hypot(origin.x-previous.x,origin.z-previous.z)-.18;
 const incomingVelocity=add(mul(incoming,previousLength/course.air),v(0,-.08/course.air-9.81*course.air/2,0)),split=course.ground*.48;let f:JumpFrame;
 if(t<split){f=plant(between(land,bottom,t/split),flats,[-.12*(1-(t/split)**2*(3-2*t/split)),0]);f.hip=hermitePoint(land.hip,bottom.hip,incomingVelocity,v(0,0,0),t/split,split);}
 else if(t<course.ground){const a=(t-split)/(course.ground-split);f=between(bottom,take,a);f=plant(f,flats,f.pitches);f.hip=hermitePoint(bottom.hip,take.hip,v(0,0,0),launchVelocity,a,course.ground-split);}
 else {
  const q=(t-course.ground)/course.air;
  f=ballistic(take,nextLand,q,course.air,course.tuck);
  const edge=.04,sample=(a:number)=>ballistic(take,nextLand,a,course.air,course.tuck).ankles[0];
  const velocity=(a:number)=>mul(sub(sample(a+1e-6),sample(a-1e-6)),1/(2e-6*course.air));
  if(q<edge)f.ankles[0]=hermitePoint(sample(0),sample(edge),v(0,0,0),velocity(edge),q/edge,course.air*edge);
  if(q>1-edge)f.ankles[0]=hermitePoint(sample(1-edge),sample(1),velocity(1-edge),v(0,0,0),(q-1+edge)/edge,course.air*edge);
 }
 f.ankles[1]=add(f.hip,v(.15,-.49,-.20));f.pitches[1]=.22;
 return {f,offset:mul(course.advance,p)};
}
function lowHurdle(id:string,center:Vec3,lateral=false):NonNullable<NonNullable<StudyPose['apparatus']>['rods']>{
 const point=(x:number,y:number,z:number)=>add(center,lateral?v(z,y,x):v(x,y,z));return [rod(id+'-bar',point(-.42,.15,0),point(.42,.15,0),.010),rod(id+'-left',point(-.42,.01,0),point(-.42,.15,0),.010),rod(id+'-right',point(.42,.01,0),point(.42,.15,0),.010),rod(id+'-left-base',point(-.42,.01,-.12),point(-.42,.01,.12),.010),rod(id+'-right-base',point(.42,.01,-.12),point(.42,.01,.12),.010)];
}
function pose(phase:number,course:HopCourse,kind:'forward'|'side-line'|'front-line'|'crossover'|'hurdle'|'side-hurdle'){
 const {f,offset}=singleHop320Frame(phase,course),side=kind==='side-line'||kind==='side-hurdle',p=jumpPose(f,offset,{yaw:side?18:-62,pitch:11,viewBox:side?'-45 -35 465 410':'-40 -35 460 410'});
 if(kind==='side-line'||kind==='crossover')p.apparatus={rods:[rod('floor-line',v(0,.004,-2),v(0,.004,2),.003)]};
 if(kind==='front-line')p.apparatus={rods:[rod('floor-line',v(-.55,.004,0),v(.55,.004,0),.003)]};
 if(kind==='hurdle')p.apparatus={rods:[-3,-2,-1,0,1,2,3].flatMap((n,i)=>lowHurdle('hurdle-'+i,v(0,0,.36+.72*n-offset.z)))};
 if(kind==='side-hurdle')p.apparatus={rods:lowHurdle('hurdle',v(0,0,0),true)};
 return openJumpArms(p);
}
const singleKeys=[{phase:0,label:'同脚接地'},{phase:.19,label:'屈髋屈膝缓冲'},{phase:.39,label:'同脚蹬出'},{phase:.65,label:'连续腾空'},{phase:.95,label:'准备同脚接回'}];
const doubleKeys=[{phase:0,label:'左侧接地'},{phase:.18,label:'同脚蹬出'},{phase:.36,label:'越线腾空'},{phase:.50,label:'另一侧同脚接地'},{phase:.86,label:'反向腾空'}];
export const repeatedSingleHopStudy=study('single-leg-repeated-forward-hop','Repeated Single-leg Forward Hop','单腿连续前跳','同一只脚连续向前起跳和落地，接地后立即缓冲蹬出；另一条腿保持悬空，镜头跟随推进。',p=>pose(p,forward,'forward'),singleKeys,760);
export const singleLateralLineHopStudy=study('single-leg-lateral-line-hop','Single-leg Lateral Line Hop','单腿侧向连续跳线','同一只脚低幅向左右越线，短暂缓冲后反向弹回，另一脚始终悬空。',p=>pose(p,lineSide,'side-line'),doubleKeys,1120);
export const singleForwardBackHopStudy=study('single-leg-forward-back-line-hop','Single-leg Forward-back Line Hop','单腿前后连续跳线','同一只脚向前、向后低幅越过地面标线，保持连续节奏与单脚接地。',p=>pose(p,lineForward,'front-line'),doubleKeys.map(k=>({...k,label:k.label.replace('左侧','线后').replace('另一侧','线前')})),1120);
export const crossoverHopStudy=study('single-leg-crossover-hop','Single-leg Crossover Hop','单腿交叉跨线前跳','同一只脚在前进时交替落到中线两侧，先离地再跨线；另一脚保持悬空，身体仍面向前方。',p=>pose(p,crossover,'crossover'),doubleKeys.map(k=>({...k,label:k.label.replace('反向腾空','再次跨线前跳')})),1520);
export const singleHurdleHopsStudy=study('single-leg-hurdle-hops','Single-leg Hurdle Hops','单腿连续越栏','同一只脚连续越过低栏，腾空时收腿取得实际净空，落地短暂缓冲后接续下一跳。',p=>pose(p,hurdles,'hurdle'),singleKeys,790);
export const singleLateralHurdleHopsStudy=study('single-leg-lateral-hurdle-hops','Single-leg Lateral Hurdle Hops','单腿侧向连续越栏','身体保持朝前，同一只脚侧向越过低栏并接地，再反向越回；栏高与腾空收腿清楚可见。',p=>pose(p,lateralHurdle,'side-hurdle'),doubleKeys.map(k=>({...k,label:k.label.replace('越线','越栏')})),1580);
export const hopPlyometric320Studies=[repeatedSingleHopStudy,singleLateralLineHopStudy,singleForwardBackHopStudy,crossoverHopStudy,singleHurdleHopsStudy,singleLateralHurdleHopsStudy] as const;
