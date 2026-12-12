import { add, cross, dot, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { body, SIDES, X, Y, Z } from './expansion-common.js';
import { accessoryPose } from './accessory-upper.js';
import { foot } from './bodyweight-common.js';
import { garmentGeometry, garmentRingPoints } from './shorts.js';
import { pad, rod } from './machine-common.js';

/** Clip complete garment faces to a finite, horizontal seat before fitting contact. */
export function seatContact360(pose:StudyPose,zMin=-.20,zMax=.15,halfWidth=.23,upper=false):number {
 const garment=garmentGeometry(pose),bounds:[keyof Vec3,number,number][]=[['x',1,halfWidth],['x',-1,halfWidth],['z',1,zMax],['z',-1,-zMin]];let low=upper?-Infinity:Infinity;
 for(const rings of [garment.pelvis,...garment.legs.map(l=>l.rings)])for(let i=1;i<rings.length;i++){
  const a=garmentRingPoints(rings[i-1],64),b=garmentRingPoints(rings[i],64);
  for(let k=0;k<64;k++){let points=[a[k],a[(k+1)%64],b[(k+1)%64],b[k]];
   for(const [axis,sign,bound] of bounds){const next:Vec3[]=[];for(let j=0;j<points.length;j++){const p=points[j],q=points[(j+1)%points.length],dp=bound-sign*p[axis],dq=bound-sign*q[axis];if(dp>=0)next.push(p);if((dp>=0)!==(dq>=0))next.push(add(p,mul(sub(q,p),dp/(dp-dq))));}points=next;}
   for(const p of points)low=upper?Math.max(low,p.y):Math.min(low,p.y);
  }
 }return low;
}
const seatHeights=new Map<string,number>();
export function seated360(lean=-.10,height=.64,back=true):StudyPose {
 const up=v(0,Math.cos(lean),Math.sin(lean)),front=unit(cross(X,up)),hips=v(0,height,0),p=accessoryPose(body(hips,up,[v(-.18,.07,.46),v(.18,.07,.46)]));
 for(const [side] of SIDES)foot(p,side,p.joints[`${side}Ankle`]);
 const key=`${lean}/${height}`;let y=seatHeights.get(key);if(y===undefined){y=seatContact360(p)-.0002;seatHeights.set(key,y);}
 p.apparatus={pads:[pad('seat',v(0,y,-.025),Z,.35,.46,Y,X,.06),...(back?[pad('back',add(add(hips,mul(up,.30)),mul(front,-.1252)),up,.51,.32,front,X,.055)]:[])],rods:[rod('base',v(0,.03,-.43),v(0,.03,.82),.026),rod('rear-foot',v(-.50,.03,-.40),v(.50,.03,-.40),.03),rod('front-foot',v(-.50,.03,.82),v(.50,.03,.82),.03),rod('seat-post',v(0,.03,-.03),v(0,y-.06,-.03),.026),...(back?[rod('back-post',v(0,.03,-.33),add(add(hips,mul(up,.45)),mul(front,-.19)),.025)]:[])]};
 p.camera={yaw:52,pitch:13,viewBox:'-35 15 430 355'};return p;
}
/** Explicit shaft and palm frames stay perpendicular to the full forearm. */
export function fixedGrip360(p:StudyPose,side:'left'|'right',axis:Vec3){const j=p.joints,reach=unit(sub(j[`${side}Wrist`],j[`${side}Elbow`])),shaft=unit(axis),normal=unit(cross(shaft,reach)),sign=side==='left'?-1:1;
 if(Math.abs(dot(shaft,reach))>.99)throw new RangeError('A grip shaft cannot point through the wrist');
 (p.handholds??={})[side]={center:add(j[`${side}Wrist`],mul(reach,.05)),axis:shaft,grip:'pronated',palmNormal:normal,thumb:mul(unit(cross(normal,reach)),sign)};
 return p.handholds[side]!;
}
