import {add,blend,BODY,cross,dot,mul,sub,unit,v} from './rig.js';
import type {StudyPose,Vec3} from './rig.js';
import {garmentGeometry,garmentRingPoint} from './shorts.js';
import {groundPose} from './mobility-common.js';
import {SIDES} from './expansion-common.js';
import {closedContourFloor} from './floor-contact.js';
import {supportHand} from './bodyweight-common.js';
import {TORSO_SECTIONS,torsoFrameAt} from './torso-curve.js';

/** Translation along one axis that brings the chest or shorts to the
 * sphere. Include the strips between adjacent material rings. */
export function fitBall(p:StudyPose,ball:Vec3,r:number,axis:Vec3,legs=false){
 const g=garmentGeometry(p),torso=TORSO_SECTIONS.map(([t,rx,rz])=>({...torsoFrameAt(p,t),rx,rz}));
 const patches=[torso,g.pelvis,...g.legs.map(l=>l.rings)];
 if(legs){
  for(const side of ['left','right'] as const){
   const j=p.joints,hip=j[`${side}Hip`],knee=j[`${side}Knee`],ankle=j[`${side}Ankle`];
   const centers=[blend(hip,knee,.39),blend(hip,knee,.48),blend(hip,knee,.58),blend(hip,knee,.92),knee,blend(knee,ankle,.12),blend(knee,ankle,.40),blend(knee,ankle,.76),ankle];
   const radii=[.094,.092,.088,.061,.052,.056,.077,.049,.029];
   patches.push(centers.map((center,i)=>{
    const u=unit(sub(centers[Math.min(8,i+1)],centers[Math.max(0,i-1)])),side=unit(cross(u,v(1,0,0)));
    return {center,side,front:cross(u,side),rx:radii[i],rz:radii[i]};
   }));
  }
 }
 let correction=-Infinity;
 for(const rings of patches){
  for(let k=0;k<64;k++){
   const angle=k*Math.PI/32;
   let previous=garmentRingPoint(rings[0],angle);
   for(let i=1;i<rings.length;i++){
    const end=garmentRingPoint(rings[i],angle);
    for(let j=0;j<=6;j++){
     const d=sub(ball,blend(previous,end,j/6)),height=dot(d,axis),radial=sub(d,mul(axis,height)),disc=r*r-dot(radial,radial);
     if(disc>=0)correction=Math.max(correction,height+Math.sqrt(disc));
    }
    previous=end;
   }
  }
 }
 return Number.isFinite(correction)?add(mul(axis,correction),mul(axis,.0005)):mul(axis,0);
}

/** Place the back on the actual floor before defining the leg supports. */
export function floorBridge(angle:number, contact:'rings'|'outline'='rings'){
 const up=v(0,-Math.sin(angle),-Math.cos(angle)),frontY=Math.cos(angle);
 const back=TORSO_SECTIONS.map(([t,,depth])=>(t-1)*BODY.torso*up.y-depth*frontY);
 const shoulderY=contact==='outline'
  ? -closedContourFloor([...back,...TORSO_SECTIONS.map(([t,,depth])=>(t-1)*BODY.torso*up.y+depth*frontY).reverse()],.75)
  : -Math.min(...back);
 const shoulders=v(0,shoulderY,-.40),hips=sub(shoulders,mul(up,BODY.torso)),p=groundPose(hips,up);
 const dy=.1151-shoulderY,neck=add(shoulders,v(0,dy,-Math.sqrt(.115**2-dy**2)));
 p.joints.neck=neck;p.joints.head=add(neck,v(0,-.017,-Math.sqrt(.12**2-.017**2)));
 for(const[side,s]of SIDES)supportHand(p,side,v(s*.28,0,-.04),v(s,.25,.2));
 return p;
}
