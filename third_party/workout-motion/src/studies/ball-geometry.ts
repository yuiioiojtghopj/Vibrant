import { add, dot, mul, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import type { StudyPath } from './draw.js';
/** Opt-in spheres: world-space seams rotate with rolling, old art never enters this path. */
export function ballPaths(ball:NonNullable<StudyPose['balls']>[number],view:Vec3,right:Vec3,up:Vec3):StudyPath[]{
 const xy=(p:Vec3)=>`${+(180+132*dot(p,right)).toFixed(3)},${+(315-132*dot(p,up)).toFixed(3)}`,ink='var(--figure-ink,#e5e4e2)',paper='var(--figure-paper,#151718)',r=ball.radius;
 const circle=Array.from({length:64},(_,i)=>add(ball.center,add(mul(right,r*Math.cos(i*Math.PI/32)),mul(up,r*Math.sin(i*Math.PI/32))))),parts:StudyPath[]=[{id:`ball-${ball.id}-body`,d:circle.map((p,i)=>`${i?'L':'M'}${xy(p)}`).join('')+'Z',fill:paper,stroke:ink,width:1.4,depth:dot(ball.center,view)+r*.66}];
 for(let seam=0;seam<3;seam++){let d='',pen=false;for(let i=0;i<=96;i++){const a=i*Math.PI/48,theta=seam*Math.PI/3,local=v(Math.cos(a)*Math.cos(theta),Math.sin(a),Math.cos(a)*Math.sin(theta)),rot=ball.rotation??0,q=v(local.x,local.y*Math.cos(rot)-local.z*Math.sin(rot),local.y*Math.sin(rot)+local.z*Math.cos(rot));if(dot(q,view)>=0){d+=`${pen?'L':'M'}${xy(add(ball.center,mul(q,r)))}`;pen=true;}else pen=false;}
 parts.push({id:`ball-${ball.id}-seam-${seam}`,d,fill:'none',stroke:'var(--figure-muted,#969b9e)',width:.65,depth:dot(ball.center,view)+r+.0001});}
 return parts;
}
