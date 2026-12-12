import { add, cross, dot, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { X, Y, Z } from './expansion-common.js';
import { attachCableHandle } from './cable-common.js';
import { grip, rod } from './machine-common.js';
import { shoeGeometry } from './feet.js';
/** A flat elastic strip, drawn as two continuous edges. Unlike a cable its length changes under load. */
export function bandLine(pose:StudyPose,id:string,a:Vec3,b:Vec3,width=.012,hint=X){
 const dir=unit(sub(b,a)),raw=sub(hint,mul(dir,dot(hint,dir))),across=unit(dot(raw,raw)>.001?raw:cross(dir,Z)),edge=mul(across,width/2);
 const cables=[...pose.apparatus?.cables??[],{id:id+'-edge-a',a:add(a,edge),b:add(b,edge)},{id:id+'-edge-b',a:sub(a,edge),b:sub(b,edge)},{id:id+'-end',a:add(b,edge),b:sub(b,edge)}];pose.apparatus={...pose.apparatus,cables};
}
export function bandAnchor(pose:StudyPose,id:string,point:Vec3){pose.apparatus={...pose.apparatus,rods:[...pose.apparatus?.rods??[],rod(id+'-post',v(point.x,.025,point.z),v(point.x,point.y+.12,point.z),.018),rod(id+'-base',v(point.x-.15,.02,point.z),v(point.x+.15,.02,point.z),.02),rod(id+'-foot',v(point.x,.02,point.z-.15),v(point.x,.02,point.z+.15),.02)]};}
export function bandHandle(pose:StudyPose,side:'left'|'right',center:Vec3,anchor:Vec3,pole:Vec3,axis=Y){
 grip(pose,side,center,axis,pole);attachBandHandle(pose,side,anchor,axis);
}
export function attachBandHandle(pose:StudyPose,side:'left'|'right',anchor:Vec3,axis=Y){
 attachCableHandle(pose,side,anchor,axis,.065);
 const cable=pose.apparatus!.cables!.find(c=>c.id===side+'-cable')!;pose.apparatus!.cables=pose.apparatus!.cables!.filter(c=>c!==cable);bandLine(pose,side+'-elastic',cable.a,cable.b,.014,X);
}
export function soleBandAnchor(pose:StudyPose,side:'left'|'right'){const g=shoeGeometry(pose,side),s=side==='left'?-1:1,a=g.point(.07,-.058,.015),b=g.point(.07,.058,.015);pose.apparatus={...pose.apparatus,cables:[...pose.apparatus?.cables??[],{id:side+'-sole-loop',a,b}]};return g.point(.07,s*.058,.025);}
