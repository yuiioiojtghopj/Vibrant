import {gripTube} from "./grip-tube.js";
import type {PalmHull} from "./palm-occlusion.js";
import { add, cross, dot, length, mul, sub, unit } from "./rig.js";
import type { StudyPose, Vec3 } from "./rig.js";
import type { StudyPath } from "./draw.js";

export type Kettlebell = NonNullable<StudyPose["kettlebells"]>[number];
export function bellAtGrip(id: string, grip: Vec3, axis: Vec3, down: Vec3, wide = false): Kettlebell {
  const up = mul(unit(down), -1), across = unit(sub(axis, mul(up, dot(axis, up))));
  return { id, center: add(grip, mul(up, -.165)), axis: across, up, radius: wide ? .098 : .086, handleHalfWidth: wide ? .140 : .087, handleRise: .165, handleRadius: .012 };
}
/** One rigid U: side horns enter the bell, rounded shoulders join the top bar. */
export function kettlebellHandle(b: Kettlebell): Vec3[] {
  const w=b.handleHalfWidth, h=b.handleRise;
  const local = (x: number,y: number) => add(b.center,add(mul(b.axis,x),mul(b.up,y)));
  const horn=Math.min(w*.70,b.radius*.80);
  const points=[local(-horn,.048),local(-w,.090)];
  for(let i=0;i<=6;i++) { const a=Math.PI-i*Math.PI/12;points.push(local(-w+.026+Math.cos(a)*.026,h-.026+Math.sin(a)*.026)); }
  points.push(local(w-.026,h));
  for(let i=1;i<=6;i++) { const a=Math.PI/2-i*Math.PI/12;points.push(local(w-.026+Math.cos(a)*.026,h-.026+Math.sin(a)*.026)); }
  points.push(local(w,.090),local(horn,.048));
  return points;
}
export function kettlebellGrip(b: Kettlebell): Vec3 { return add(b.center,mul(b.up,b.handleRise)); }

/** Opt-in equipment drawing. Old poses do not call this path. */
export function kettlebellPaths(b: Kettlebell, view: Vec3, right: Vec3, up: Vec3, hands:PalmHull[]=[]): StudyPath[] {
  const project=(p:Vec3)=>({x:180+dot(p,right)*132,y:315-dot(p,up)*132});
  const xy=(p:Vec3)=>{const q=project(p);return `${+q.x.toFixed(3)},${+q.y.toFixed(3)}`;};
  const path=(points:Vec3[])=>points.map((p,i)=>`${i?'L':'M'}${xy(p)}`).join('');
  const parts:StudyPath[]=[],ink='var(--figure-ink,#e5e4e2)',paper='var(--figure-paper,#151718)';
  const handle=kettlebellHandle(b), groups=[handle.slice(0,9),handle.slice(8,10),handle.slice(9)];
  // Local depths keep the far half of a passing handle behind the fingers.
  if(b.splitHandle)parts.push(...gripTube('kettlebell-'+b.id+'-handle',handle,b.handleRadius,view,right,up,hands,paper,ink));
  else groups.forEach((points,i)=>{
    const depth=points.reduce((sum,p)=>sum+dot(p,view),0)/points.length+b.handleRadius;
    const d=path(points),id=`kettlebell-${b.id}-handle-${i}`;
    parts.push({id,d,fill:'none',stroke:ink,width:2*b.handleRadius*132+1.25,depth});
    parts.push({id:`${id}-inner`,d,fill:'none',stroke:paper,width:2*b.handleRadius*132-1.05,depth:depth+.0001});
  });
  const circle=Array.from({length:48},(_,i)=>add(b.center,add(mul(right,b.radius*Math.cos(i*Math.PI/24)),mul(up,b.radius*Math.sin(i*Math.PI/24)))));
  parts.push({id:`kettlebell-${b.id}-body`,d:path(circle)+'Z',fill:paper,stroke:ink,width:1.45,depth:dot(b.center,view)+b.radius*.66});
  const tangent=unit(cross(b.up,view)),front=unit(sub(view,mul(b.up,dot(view,b.up))));
  const seam=Array.from({length:9},(_,i)=>add(add(b.center,mul(b.up,-b.radius*.65)),add(mul(tangent,Math.sin((i-4)*.12)*b.radius*.76),mul(front,Math.cos((i-4)*.12)*b.radius*.76))));
  parts.push({id:`kettlebell-${b.id}-base`,d:path(seam),fill:'none',stroke:'var(--figure-muted,#969b9e)',width:.6,depth:dot(b.center,view)+b.radius+.0002});
  return parts;
}

/** A complete separated leg can order the bell even when its knee is much
 * nearer the camera than the single depth assigned to the leg silhouette. */
export function orderPassingBell(pose:StudyPose,bell:Kettlebell,parts:StudyPath[],view:Vec3){
 let farther=-Infinity,nearer=Infinity;
 for(const side of ['left','right'] as const){
  const j=pose.joints;
  const order=(a:Vec3,b:Vec3,r:number)=>{
   const delta=sub(b,a),axis=unit(delta),along=Math.max(0,Math.min(length(delta),dot(sub(bell.center,a),axis)));
   const gap=sub(add(a,mul(axis,along)),bell.center);
   return length(gap)>r+bell.radius?Math.sign(dot(gap,view)):0;
  };
  const thigh=order(j[`${side}Hip`],j[`${side}Knee`],.105),shin=order(j[`${side}Knee`],j[`${side}Ankle`],.085);
  const leg=parts.find(part=>part.id===side+'-leg');
  if(!leg||thigh!==shin)continue;
  if(shin>0)nearer=Math.min(nearer,leg.depth-.001);
  if(shin<0)farther=Math.max(farther,leg.depth+.001);
 }
 for(const part of parts){
  const base=part.id==='kettlebell-'+bell.id+'-base';
  if(base||part.id==='kettlebell-'+bell.id+'-body'){
   const bias=base?.0001:0;part.depth=Math.max(farther+bias,Math.min(nearer+bias,part.depth));
  }
 }
}
