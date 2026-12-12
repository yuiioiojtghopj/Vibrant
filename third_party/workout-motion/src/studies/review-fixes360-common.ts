import { add, bendJoint, BODY, cross, dot, mul, sub, unit, v } from './rig.js';
import type { MotionStudy, StudyPose, Vec3 } from './rig.js';
import { SIDES } from './expansion-common.js';
import { foot } from './bodyweight-common.js';
import { garmentGeometry, garmentRingPoints } from './shorts.js';
import { shoeGeometry } from './feet.js';
import { bandLine } from './bands-common.js';

/** Reposition the feet at floor height.
 * Preserve each upper-body trajectory and apparatus. Only a raised ankle needs
 * a new fixed-length leg solve; the original knee branch remains the pole. */
export function groundedReviewMotion(motion:MotionStudy):MotionStudy {
 let seatShift:number|undefined;
 return {...motion,pose:phase=>{
  const p=motion.pose(phase);let lowered=false;p.feet='air';p.surfaceFeet=true;p.exactFeetContours=true;
  for(const[side]of SIDES){const j=p.joints,old=j[`${side}Ankle`],ankle={...old,y:.07},hip=j[`${side}Hip`],pole=sub(j[`${side}Knee`],hip),toe=j[`${side}Toe`],forward=unit(v(toe.x-old.x,0,toe.z-old.z));
   if(Math.abs(old.y-.07)>1e-10){j[`${side}Knee`]=bendJoint(hip,ankle,BODY.thigh,BODY.shin,pole);lowered=true;}
   foot(p,side,ankle,forward,v(0,1,0));
  }
  const seat=p.apparatus?.pads?.find(q=>q.id==='seat');
  if(lowered&&seat){
   const normal=seat.normal??unit(cross(seat.axis,seat.across??v(1,0,0)));
   seatShift??=finiteSeatGap(p,seat)-.0002;
   const offset=mul(normal,seatShift);
   p.apparatus={...p.apparatus,pads:p.apparatus!.pads!.map(q=>q===seat?{...q,center:add(q.center,offset)}:q),rods:p.apparatus!.rods?.map(r=>r.id==='seat-post'?{...r,b:add(r.b,offset)}:r.id==='front-foot'?{...r,a:{...r.a,z:.79},b:{...r.b,z:.79}}:r.id==='base'?{...r,b:{...r.b,z:.79}}:r)};
  }
  return p;
 }};
}

/** Clip garment faces against the finite seat footprint, then use its front surface. */
function finiteSeatGap(p:StudyPose,pad:NonNullable<NonNullable<StudyPose['apparatus']>['pads']>[number]){
 const axis=unit(pad.axis),across=unit(pad.across??v(1,0,0)),normal=pad.normal??unit(cross(axis,across)),g=garmentGeometry(p);let low=Infinity;
 for(const rings of[g.pelvis,...g.legs.map(q=>q.rings)])for(let i=1;i<rings.length;i++){
  const at=(q:Vec3)=>{const d=sub(q,pad.center);return v(dot(d,axis),dot(d,across),dot(d,normal));},a=garmentRingPoints(rings[i-1],64).map(at),b=garmentRingPoints(rings[i],64).map(at);
  for(let k=0;k<64;k++){let poly=[a[k],a[(k+1)%64],b[(k+1)%64],b[k]];
   for(const [key,sign,bound]of[['x',1,pad.length/2],['x',-1,pad.length/2],['y',1,pad.width/2],['y',-1,pad.width/2]] as const){const next:Vec3[]=[];for(let j=0;j<poly.length;j++){const p=poly[j],q=poly[(j+1)%poly.length],dp=bound-sign*p[key],dq=bound-sign*q[key];if(dp>=0)next.push(p);if((dp>=0)!==(dq>=0))next.push(add(p,mul(sub(q,p),dp/(dp-dq))));}poly=next;}
   for(const q of poly)low=Math.min(low,q.z);
  }
 }return low;
}
/** The same continuous band runs below both soles; outer exits have a visible turn. */
export function joinStandingBand(p:StudyPose){
 const left=shoeGeometry(p,'left'),right=shoeGeometry(p,'right');
 bandLine(p,'between-soles',left.point(.07,.058,.015),right.point(.07,-.058,.015),.012,v(0,0,1));
 for(const[side,sign]of SIDES){const g=shoeGeometry(p,side);bandLine(p,side+'-sole-turn',g.point(.07,sign*.058,.015),g.point(.07,sign*.058,.025),.012,v(0,0,1));}
}
export function joinSeatedBand(p:StudyPose){
 const a=shoeGeometry(p,'left').point(.10,.058,.012),b=shoeGeometry(p,'right').point(.10,-.058,.012);
 bandLine(p,'between-feet',a,b,.012,v(0,1,0));
}
