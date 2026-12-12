import { add, mul, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { body, cycle, dumbbell, SIDES, stages, study, X } from './expansion-common.js';
import { foot, legTo } from './bodyweight-common.js';
import { accessoryPose } from './accessory-upper.js';
import { groundPose } from './mobility-common.js';
import { grip, rod } from './machine-common.js';
import { norm, plantedAnkle } from './plyometric-common.js';

export const renegadeRowStudy=study('renegade-row','Renegade Row','哑铃叛徒划船','双脚分开、两只哑铃支撑高平板，保持骨盆稳定，左右交替将一只哑铃拉向髋侧，再放回地面。',p=>{
 const t=norm(p),active=t<.5?'left':'right',a=cycle((t% .5)*2),pitch=-1.10,ankleY=-.19*Math.sin(pitch)+.07*Math.cos(pitch),uy=(.68-ankleY)/1.337,up=v(0,uy,Math.sqrt(1-uy*uy)),pose=groundPose(add(v(0,ankleY,-.85),mul(up,.847)),up),weights=[];
 for(const[side,s]of SIDES){legTo(pose,side,v(s*.28,ankleY,-.85),v(0,-1,0),v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));const amount=side===active?a:0,center=v(s*.30,.075+.30*amount,.53-.22*amount);grip(pose,side,center,X,v(s*.3,-.2,-1));weights.push(dumbbell(side,center,X,.075));}
 pose.dumbbells=weights;pose.camera={yaw:60,pitch:20,viewBox:'-45 110 460 255'};return pose;
},[{phase:0,label:'双铃撑地、宽脚平板'},{phase:.22,label:'左手划向髋侧'},{phase:.5,label:'左铃放回、准备换侧'},{phase:.72,label:'右手划向髋侧'}],5200);

export const suspensionFalloutStudy=study('suspension-fallout','Suspension Fallout','悬挂带前倾伸展','背对高处锚点，双手握悬挂把手，保持身体长线以前掌为支点向前倾，双臂向头顶延伸后收回。',p=>{
 const a=cycle(p),angle=.20+.45*a,pitch=-.18-.55*a,flat=[v(-.17,.07,0),v(.17,.07,0)] as const,feet=[plantedAnkle(flat[0],pitch),plantedAnkle(flat[1],pitch)] as const,ankleCenter=mul(add(feet[0],feet[1]),.5),up=v(0,Math.cos(angle),Math.sin(angle)),hips=add(ankleCenter,mul(up,.865)),pose=accessoryPose(body(hips,up,feet)),rods=[],cables:Array<{id:string;a:Vec3;b:Vec3}>=[];
 for(const[i,[side,s]]of SIDES.entries()){foot(pose,side,feet[i],v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));const handY=1.14+.68*a,anchor=v(s*.35,2.40,-.60),handZ=anchor.z+Math.sqrt(1.80**2-.09**2-(anchor.y-handY)**2),center=v(s*.35,handY,handZ);grip(pose,side,center,X,v(s*.5,-.5,.4));const ends=[add(center,v(-.09,0,0)),add(center,v(.09,0,0))];rods.push(rod(side+'-suspension-grip',ends[0],ends[1],.014));ends.forEach((end,k)=>cables.push({id:side+'-suspension-strap-'+k,a:anchor,b:end}));}
 rods.push(rod('anchor-beam',v(-.72,2.40,-.60),v(.72,2.40,-.60),.025),rod('left-post',v(-.72,.025,-.60),v(-.72,2.40,-.60),.025),rod('right-post',v(.72,.025,-.60),v(.72,2.40,-.60),.025));pose.apparatus={rods,cables};pose.camera={yaw:61,pitch:12,viewBox:'-100 -70 565 440'};return pose;
},stages('背对锚点、握柄站稳','身体前倾、抬高手柄','长线伸展后受控收回'),4700);
export const supportStrengthStudies=[renegadeRowStudy,suspensionFalloutStudy] as const;
