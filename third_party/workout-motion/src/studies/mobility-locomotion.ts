import { add, bendJoint, blend, mul, sub, unit, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { arm, body, cycle, SIDES, stages, study, Y } from './expansion-common.js';
import { foot, forefootFrame, supportHand } from './bodyweight-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { applyTorsoCurve, torsoFrameAt } from './torso-curve.js';
import { ballistic, between, flatFeet, frac, frame, hermite, jumpPose, norm, plant, plantedAnkle, smooth } from './plyometric-common.js';

export const inchwormStudy=study('inchworm','Inchworm Walkout','毛毛虫爬行','双脚固定，从前屈撑地开始交替向前走手到高平板，再逐步走手回来；不跳脚。',p=>{
 const t=norm(p),out=t<.5,q=(out?t:t-.5)*12,index=Math.min(5,Math.floor(q)),part=q-index;
 const travel=(side:number)=>{const before=Math.floor((index+1-side)/2),moving=index%2===side;return {z:Math.max(0,Math.min(3,before+(moving?smooth(part):0)))*(.955/3),y:moving?.055*Math.sin(Math.PI*part)**2:0};};
 const hands=[travel(0),travel(1)];if(!out)for(const h of hands)h.z=.955-h.z;
 const a=(hands[0].z+hands[1].z)/1.91,pitch=-1.10*a,ankles:[Vec3,Vec3]=[plantedAnkle(v(-.15,.07,-.85),pitch),plantedAnkle(v(.15,.07,-.85),pitch)],gap=(hands[0].z-hands[1].z)/2,shoulderY=Math.min(.53+.0935*a,.038+Math.sqrt(.587**2-.05**2-gap*gap)),shoulders=v(0,shoulderY,-.35+.955*a),ankleCenter=mul(add(ankles[0],ankles[1]),.5),hip=bendJoint(ankleCenter,shoulders,.867,.49,Y),up=unit(sub(shoulders,hip)),pose=accessoryPose(body(hip,up,ankles));
 for(const[i,[side,s]]of SIDES.entries()){foot(pose,side,ankles[i],v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));supportHand(pose,side,v(s*.25,hands[i].y,-.30+hands[i].z),v(s,-.2,-.5));}
 pose.camera={yaw:68,pitch:14,viewBox:'-55 105 470 255'};return pose;
},[{phase:0,label:'前屈、双掌靠近脚前'},{phase:.25,label:'双手交替向前走'},{phase:.5,label:'伸展成高平板'},{phase:.75,label:'双手逐步走回'}],8000);

export const lungeWithRotationStudy=study('lunge-with-rotation','Lunge with Rotation','弓步转体','分腿站稳后下沉进入弓步，胸廓转向前腿侧，回正后站起；脚底支撑不变。',p=>{
 const a=cycle(p),twist=.85*cycle(Math.max(0,Math.min(1,(norm(p)-.12)/.76))),front=v(.15,.07,.47),f=forefootFrame(-1.05),rear=v(-.15,f.height,-.43),hips=v(0,.78-.23*a,.02),pose=accessoryPose(body(hips,Y,[rear,front]));
 foot(pose,'left',rear,f.forward,f.normal);foot(pose,'right',front);applyTorsoCurve(pose,{pelvisUp:Y,flexion:0,twist});
 const top=torsoFrameAt(pose,1);for(const[side,s]of SIDES)arm(pose.joints,side,add(add(top.center,mul(top.front,.43)),add(mul(top.side,s*.12),v(0,-.08,0))),add(mul(top.side,s),v(0,-.5,0)));
 pose.camera={yaw:43,pitch:12,viewBox:'-40 5 440 360'};return pose;
},stages('分腿准备','下沉后转动胸廓','胸廓转向前腿侧'),5400);

export const jumpingJackStudy=study('jumping-jack','Jumping Jack','开合跳','双脚在腾空时向外打开并举臂，落地缓冲后再次跳起并拢双脚、放下双臂。',p=>{
 const t=norm(p),opening=t<.5,q=(t*2)%1,time=q*.66,startWidth=opening?.11:.37,endWidth=opening?.37:.11,a=flatFeet(v(0,0,0),startWidth),b=flatFeet(v(0,0,0),endWidth);
 const h0=opening?.94:.905,h1=opening?.905:.94,take=plant(frame(v(0,h0,0),a,.02,.1,.1),a,[-.42,-.42]),land=plant(frame(v(0,h1,0),b,.02,.1,.1),b,[-.42,-.42]);
 const low=frame(v(0,.84,0),a,.04,.1,.1);let f;
 if(time<.24){const g=time/.24,dip=Math.sin(Math.PI*g)**2;f=plant(between(take,low,dip),a,[-.42*(1-dip),-.42*(1-dip)]);f.hip.y=hermite(h0,h0,(h0-h1)/.42-9.81*.42/2,(h1-h0)/.42+9.81*.42/2,g,.24);}else{const q=frac(time,.24,.66);f=ballistic(take,land,q,.42,.02);f.ankles=[0,1].map(i=>add(blend(take.ankles[i],land.ankles[i],smooth(q)),v(0,.30*Math.sin(Math.PI*q)**2,0))) as [Vec3,Vec3];}
 const spread=opening?smooth(frac(time,.24,.66)):1-smooth(frac(time,.24,.66)),pose=jumpPose(f,v(0,0,0),{yaw:20,pitch:9,viewBox:'-45 -30 450 400'}),angle=.12+2.68*spread;
 for(const[side,s]of SIDES)raiseArm(pose,side,v(s*Math.sin(angle),-Math.cos(angle),.10),v(s*Math.sin(angle+.05),-Math.cos(angle+.05),.10));return pose;
},[{phase:0,label:'窄站位落地缓冲'},{phase:.34,label:'腾空打开'},{phase:.5,label:'宽站位、双臂举高'},{phase:.84,label:'腾空并拢'}],1320);

export const lateralShuffleStudy=study('lateral-shuffle','Lateral Shuffle','侧向滑步','保持较低重心向侧方迈步，后脚跟进但不交叉，随后向另一侧滑回。',p=>{
 // Each direction is one lead-and-follow step. The stance widens while
 // both feet are planted, allowing a continuous transfer with no back-step.
 const t=norm(p)*2,sign=t<1?1:-1,u=t%1;
 const feet:[Vec3,Vec3]=[v(-.154,.07,0),v(.154,.07,0)];
 for(const i of [0,1]){
   const first=(i===1)===(sign===1), swing=first?frac(u,.15,.33):frac(u,.67,.85);
   feet[i].x+=sign*.71*(swing**3*(10+swing*(-15+6*swing))-.5);
   feet[i].y+=.072*Math.sin(Math.PI*swing)**2;
 }
 // During single stance the pelvis accelerates away from the loaded foot.
 // Blend into the double-stance crossing at the same horizontal speed.
 const seconds=Math.min(u,1-u)*2.6, load=.86+.14*smooth(seconds/.39);
 const rate=3.99, offset=.059;
 const stance=(dt:number)=>{
   const u=frac(dt,0,.468);
   return -.509+offset*Math.cosh(rate*dt)-.012*u**3*(10+u*(-15+6*u));
 };
 const atContact=stance(.468),speed=offset*rate*Math.sinh(rate*.468);
 const x=seconds<.39?stance(0)+.095*(1-load):
   seconds<.858?stance(seconds-.39):hermite(atContact,0,speed,-1.5*atContact/.442-.5*speed,frac(seconds,.858,1.30),.442);
 const direction=sign*(u<.5?1:-1);
 const hip=v(direction*x,.627-.176*load+.065*smooth(frac(seconds,.858,1.30)),-.054);
 const up=unit(v(direction*.16*x*load/.46,1,.30));
 const pose=accessoryPose(body(hip,up,feet));
 for(const[i,[side,s]]of SIDES.entries()){foot(pose,side,feet[i]);arm(pose.joints,side,add(pose.joints[`${side}Shoulder`],v(s*.05,-.22,.29)),v(s,-.4,.1));}pose.camera={yaw:15,pitch:10,viewBox:'-80 0 520 365'};return pose;
},[{phase:0,label:'低重心、准备侧移'},{phase:.25,label:'向右滑步、后脚跟进'},{phase:.5,label:'右侧转向'},{phase:.75,label:'向左滑回'}],5200);
export const locomotionMobilityStudies=[inchwormStudy,lungeWithRotationStudy,jumpingJackStudy,lateralShuffleStudy] as const;
