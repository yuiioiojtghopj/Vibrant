import { add, blend, cross, length, mul, sub, unit, v } from './rig.js';
import { SIDES, study, Y } from './expansion-common.js';
import { halfKneel } from './mobility-common.js';
import { grip, rod, roller } from './machine-common.js';
import { cleanChannel } from './clean.js';
import { norm } from './plyometric-common.js';
import { fixedGrip360 } from './gym360-common.js';

const pullToChest=cleanChannel([[0,0],[.23,1],[.72,1],[.90,0],[1,0]]);
const pressAcross=cleanChannel([[0,0],[.23,0],[.46,1],[.52,1],[.72,0],[1,0]]);
export const halfKneelingCableLiftStudy=study('half-kneeling-cable-lift','Half-kneeling Cable Lift','半跪姿绳索低位提拉','左膝跪地、右脚在前稳定支撑，低位滑轮位于左侧；双手先把绳把拉到胸前，再向右肩前上方推出，回程依次收回。骨盆与胸廓保持朝前。',phase=>{
 const t=norm(phase),p=halfKneel(.10,.18),swivel=v(-1,.16,.65),radius=.042;
 const chest=blend(v(-.10,.72,-.02),v(0,1.03,.08),pullToChest(t));
 const hands=blend(chest,v(.18,1.22,.11),pressAcross(t));
 const axle=unit(cross(sub(hands,swivel),Y)),horizontal=unit(cross(Y,axle));
 const wheel=add(swivel,mul(horizontal,radius));
 const toward=unit(sub(hands,wheel)),up=unit(cross(axle,toward));
 const ratio=radius/length(sub(hands,wheel));
 const radial=add(mul(toward,ratio),mul(up,Math.sqrt(1-ratio*ratio)));
 const tangent=add(wheel,mul(radial,radius)),pull=unit(sub(tangent,hands));
 const span=add(mul(axle,Math.cos(-.35)),mul(cross(pull,axle),Math.sin(-.35)));
 const joint=add(hands,mul(pull,Math.sqrt(.40**2-.10**2)));
 // Swivelling low sheave. The fixed vertical cable feeds through the pivot sleeve;
 // the free span leaves the rim in the plane of the wheel.
 const entrance=swivel;
 const forkBase=v(swivel.x,.075,swivel.z);
 const rods=[rod('base-x',v(-1.18,.025,.65),v(-.82,.025,.65),.025),rod('base-z',v(-1,.025,.42),v(-1,.025,.88),.025),rod('swivel-post',v(-1,.025,.65),forkBase,.022)];
 const cables=[{id:'main-cable',a:tangent,b:joint}];
 const inletAngle=Math.atan2(radial.y,radial.x*horizontal.x+radial.z*horizontal.z);
 const onRim=(q:number)=>add(wheel,mul(add(mul(horizontal,Math.cos(q)),mul(Y,Math.sin(q))),radius));
 for(let i=0;i<12;i++){const at=(j:number)=>onRim(Math.PI+(inletAngle-Math.PI)*j/12);cables.push({id:`sheave-wrap-${i}`,a:at(i),b:at(i+1)});}
 cables.push({id:'feed-cable',a:v(entrance.x,.089,entrance.z),b:entrance});
 for(const[side,sign]of SIDES){const lug=mul(axle,sign*.041);rods.push(rod(`${side}-fork-base`,forkBase,add(forkBase,lug),.008),rod(`${side}-fork`,add(forkBase,lug),add(wheel,lug),.008));
  const hold=add(hands,mul(span,sign*.10)),axis=unit(sub(joint,hold));
  grip(p,side,hold,axis,side==='left'?v(-2,1,-1):v(0,.5,0));fixedGrip360(p,side,axis);
  const tip=add(hold,mul(axis,.075));rods.push(rod(`${side}-rope-grip`,add(hold,mul(axis,-.075)),tip,.012));cables.push({id:`${side}-rope`,a:joint,b:tip});
 }
 p.apparatus={rods,cables,rollers:[roller('lift-pulley',wheel,.070,radius,axle),roller('swivel-bearing',forkBase,.028,.046,Y)]};p.camera={yaw:37,pitch:15,viewBox:'-85 60 500 315'};return p;
},[{phase:0,label:'半跪稳定、左侧低位持绳'},{phase:.23,label:'先拉到胸前'},{phase:.46,label:'向右肩前上方推出'},{phase:.72,label:'先收回胸前'},{phase:.90,label:'回到左侧低位'}],5200);
