import {add,blend,cross,dot,length,mul,sub,unit,v} from './rig.js';
import type {HandWrap,Vec3} from './rig.js';

/** The same material coordinates describe a flat palm and fingers curling
 * around a handle. The inner skin follows the finite tube on approach. */
export function wrapPoint(wrap:HandWrap,x:number,u:number,thickness:number):Vec3{
 const {axis,outward,curl,center,radius}=wrap,around=unit(cross(axis,outward));
 const angle=u*4.35*curl-.36,normal=add(mul(outward,Math.cos(angle)),mul(around,Math.sin(angle)));
 const skin=.010+thickness;
 let point=add(center,add(mul(axis,x),add(mul(normal,radius+skin),mul(around,u*.093*(1-curl)))));
 if(wrap.floorCenter){
  const flat=add(wrap.floorCenter,v(x,-1.4*thickness,-.044+.119*u));
  point=blend(flat,point,wrap.lift??1);
 }
 const handle=wrap.handle;
 if(!handle)return point;
 // Let the inner skin slide along the closest tube surface. At a joint,
 // use the largest remaining penetration and recheck the adjacent faces.
 for(let step=0;step<8;step++){
  let intrusion=0,away=outward;
  for(let i=1;i<handle.length;i++){
   const a=handle[i-1],delta=sub(handle[i],a),square=dot(delta,delta);
   if(square<1e-12)continue;
   const u=Math.min(1,Math.max(0,dot(sub(point,a),delta)/square));
   const offset=sub(point,add(a,mul(delta,u))),d=length(offset);
   const missing=(wrap.radii?.[i-1]??radius)+skin-d;
   if(missing>intrusion){intrusion=missing;away=d>1e-10?mul(offset,1/d):outward;}
  }
  if(intrusion<1e-7)break;
  point=add(point,mul(away,intrusion+1e-7));
 }
 return point;
}
