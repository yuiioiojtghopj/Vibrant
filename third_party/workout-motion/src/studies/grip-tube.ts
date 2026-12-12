import {add,blend,cross,dot,length,mul,sub,unit} from './rig.js';
import type {Vec3} from './rig.js';
import type {StudyPath} from './draw.js';
import {crossingPalms,exposedFace} from './palm-occlusion.js';
import type {PalmHull} from './palm-occlusion.js';

export function gripTube(prefix:string,route:readonly Vec3[],radius:number,view:Vec3,right:Vec3,up:Vec3,hands:PalmHull[],fill:string,ink?:string):StudyPath[]{
 const samples=route.slice(1).flatMap((end,i)=>{
  const start=route[i],distance=length(sub(end,start));
  if(distance<1e-8)return [];
  const count=Math.ceil(distance/.012);
  return Array.from({length:count},(_,k)=>blend(start,end,k/count));
 }).concat(route.at(-1)!);
 const bands=ink?[-1.37,-.88,-.62,-.32,0,.32,.62,.88,1.37]:[-1,-.87,-.55,0,.55,.87,1];
 const rings=samples.map((center,i)=>{
  const incoming=unit(sub(center,samples[Math.max(0,i-1)])),outgoing=unit(sub(samples[Math.min(samples.length-1,i+1)],center));
  const axis=unit(add(incoming,outgoing)),sign=cross(axis,view);
  const side=length(sign)>1e-8?unit(sign):right,front=unit(cross(side,axis));
  return bands.map(r=>{
   const p=add(center,add(mul(side,radius*r),mul(front,radius*Math.sqrt(Math.max(0,1-r*r)))));
   return {x:180+132*dot(p,right),y:315-132*dot(p,up),z:dot(p,view)};
  });
 });
 const parts:StudyPath[]=[];
 const xy=(q:{x:number;y:number})=>q.x.toFixed(3)+','+q.y.toFixed(3);
 for(let i=0;i<rings.length-1;i++){
  const first=rings[i],last=rings[i+1],near=crossingPalms([...first,...last],hands);
  const layers=new Map<string,{d:string;z:number}>();
  for(let n=1;n<bands.length;n++){
   const a=first[n-1],b=last[n-1],c=last[n],d=first[n];
   const paint=ink&&(bands[n-1]>=.62||bands[n]<=-.62)?ink:fill;
   const dz=(a.z+b.z+c.z+d.z)*.25;
   const region=near.length?exposedFace([a,b,c],near)+exposedFace([a,c,d],near):'M'+xy(a)+'L'+xy(b)+'L'+xy(c)+'L'+xy(d)+'Z';
   const layer=layers.get(paint)??{d:'',z:dz};
   layer.d+=region;layer.z=Math.max(layer.z,dz,...near.map(h=>h.near+.004));layers.set(paint,layer);
  }
  for(const [paint,layer]of layers)parts.push({id:prefix+'-'+i+(paint===ink?'-edge':''),d:layer.d,depth:layer.z,
   fill:paint,stroke:paint,width:.10});
 }
 // The webbing segments have flat ends. Draw the visible disk with the
 // same palm-depth test as the side wall, including at the angled joins.
 if(!ink)for(const end of [0,samples.length-1]){
  const center=samples[end],adjacent=samples[end===0?1:end-1];
  const axis=unit(sub(center,adjacent));
  if(dot(axis,view)<=0)continue;
  const across=cross(axis,view),side=length(across)>1e-8?unit(across):right;
  const other=unit(cross(axis,side));
  const rim=Array.from({length:32},(_,i)=>{
   const angle=i*2*Math.PI/32;
   const p=add(center,add(mul(side,radius*Math.cos(angle)),mul(other,radius*Math.sin(angle))));
   return {x:180+132*dot(p,right),y:315-132*dot(p,up),z:dot(p,view)};
  });
  const near=crossingPalms(rim,hands);
  parts.push({id:prefix+'-cap-'+end,d:exposedFace(rim,near),
   depth:Math.max(dot(center,view),...near.map(h=>h.near+.004))+.00001,
   fill,stroke:fill,width:.10});
 }
 return parts;
}
