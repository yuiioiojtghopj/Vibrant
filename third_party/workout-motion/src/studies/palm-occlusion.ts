import {add,blend,cross,dot,length,mul,sub,v} from './rig.js';
import type {Vec3} from './rig.js';
import type {Point2} from './contours.js';
import {subtractPolygons} from './local-overlap.js';

type Edge=[number,number];
interface Face { ids:[number,number,number]; normal:Vec3 }

// A convex hull edge can intersect the metal surface between two skin
// samples. Keep the actual edges, so the projected cut also covers those rays.
function hullEdges(points:Vec3[]):Edge[]{
 const farthest=(value:(i:number)=>number)=>points.reduce((best,_,i)=>value(i)>value(best)?i:best,0);
 const b=farthest(i=>length(sub(points[i],points[0]))),ab=sub(points[b],points[0]);
 const c=farthest(i=>length(cross(ab,sub(points[i],points[0]))));
 const normal=cross(ab,sub(points[c],points[0])),d=farthest(i=>Math.abs(dot(normal,sub(points[i],points[0]))));
 const seed=[0,b,c,d],inside=mul(seed.reduce((sum,i)=>add(sum,points[i]),v(0,0,0)),.25);
 const face=(a:number,b:number,c:number):Face=>{
  const n=cross(sub(points[b],points[a]),sub(points[c],points[a]));
  return dot(n,sub(inside,points[a]))>0?{ids:[a,c,b],normal:mul(n,-1)}:{ids:[a,b,c],normal:n};
 };
 let faces=[face(0,b,c),face(0,b,d),face(0,c,d),face(b,c,d)];
 for(let i=0;i<points.length;i++){
  if(seed.includes(i))continue;
  const horizon=new Map<number,Edge>(),kept:Face[]=[];
  for(const f of faces){
   if(dot(f.normal,sub(points[i],points[f.ids[0]]))<=1e-12){kept.push(f);continue;}
   for(let k=0;k<3;k++){
    const a=f.ids[k],b=f.ids[(k+1)%3],key=Math.min(a,b)*points.length+Math.max(a,b);
    if(!horizon.delete(key))horizon.set(key,[a,b]);
   }
  }
  for(const [a,b]of horizon.values())kept.push(face(a,b,i));
  faces=kept;
 }
 const edges=new Map<number,Edge>();
 for(const {ids}of faces)for(let k=0;k<3;k++){
  const a=ids[k],b=ids[(k+1)%3];edges.set(Math.min(a,b)*points.length+Math.max(a,b),[a,b]);
 }
 return [...edges.values()];
}
function outline(points:Point2[]){
 const sorted=points.sort((a,b)=>a.x-b.x||a.y-b.y);
 const half=(p:Point2[])=>{const path:Point2[]=[];for(const c of p){
  while(path.length>=2){const a=path[path.length-2],b=path[path.length-1];
   if((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)>1e-9)break;
   path.pop();
  }
  path.push(c);
 }return path.slice(0,-1);};
 return [...half(sorted),...half(sorted.reverse())];
}
export function palmHull(points:Vec3[],project:(p:Vec3)=>Point2,view:Vec3){
 const edges=hullEdges(points),screen=points.map(p=>({...project(p),z:dot(p,view)}));
 return {edges,screen,left:Math.min(...screen.map(q=>q.x)),right:Math.max(...screen.map(q=>q.x)),
  top:Math.min(...screen.map(q=>q.y)),bottom:Math.max(...screen.map(q=>q.y)),near:Math.max(...screen.map(q=>q.z))};
}
export type PalmHull=ReturnType<typeof palmHull>;
export function crossingPalms(points:Point2[],hands:PalmHull[]){
 const xs=points.map(q=>q.x),ys=points.map(q=>q.y);
 return hands.filter(h=>Math.max(...xs)>=h.left&&Math.min(...xs)<=h.right&&Math.max(...ys)>=h.top&&Math.min(...ys)<=h.bottom);
}
export function exposedFace(points:(Point2&{z:number})[],hands:PalmHull[]){
 const [a,b,c]=points,dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,det=dx*ey-dy*ex;
 if(Math.abs(det)<1e-10)return 'M0,0';
 const dzdx=((b.z-a.z)*ey-(c.z-a.z)*dy)/det,dzdy=(dx*(c.z-a.z)-ex*(b.z-a.z))/det;
 const masks:Point2[][]=[];
 for(const h of hands){
  const gaps=h.screen.map(p=>p.z-a.z-dzdx*(p.x-a.x)-dzdy*(p.y-a.y));
  const front:Point2[]=h.screen.filter((_,i)=>gaps[i]>=0);
  for(const [i,j]of h.edges)if((gaps[i]>0)!==(gaps[j]>0)){
   front.push(blend(h.screen[i],h.screen[j],gaps[i]/(gaps[i]-gaps[j])));
  }
  if(front.length>2)masks.push(outline(front));
 }
 const d=points.map((p,i)=>(i?'L':'M')+p.x.toFixed(3)+','+p.y.toFixed(3)).join('')+'Z';
 return masks.length?subtractPolygons(d,masks):d;
}
