import { add, bendJoint, blend, BODY, dot, mul, sub, unit, v } from './rig.js';
import { arm, cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { foot, quadrupedPose, supportHand } from './bodyweight-common.js';
import { clamshellStudy } from './accessory-lower.js';
import { clothFloor, groundPose } from './mobility-common.js';
import { applyTorsoCurve, rotateAbout, torsoFrameAt } from './torso-curve.js';
import { norm } from './plyometric-common.js';

export const sideLyingOpenBookStudy=study('side-lying-open-book','Side-lying Open Book','侧卧开书式','采用头枕支撑、头部保持朝前的变式：侧卧屈膝，下侧前臂和手背支撑，起始双掌相对；上侧手臂打开并带动胸廓旋转，双膝保持叠放。',p=>{
 const a=cycle(p),pose=clamshellStudy.pose(0),up=v(0,.2,Math.sqrt(.96)),dy=.0042-clothFloor(pose);for(const q of Object.values(pose.joints))q.y+=dy;
 const j=pose.joints;applyTorsoCurve(pose,{pelvisUp:up,flexion:0,twist:-.65});
 const startRight={...j.rightShoulder},elbowY=.0758917,wristY=elbowY-BODY.forearm*.18,wrist=v(.38,wristY,.50),forePlanar=BODY.forearm*Math.sqrt(1-.18**2);
 const lowerElbow=(shoulder:ReturnType<typeof v>)=>{const dx=wrist.x-shoulder.x,dz=wrist.z-shoulder.z,d=Math.hypot(dx,dz),r=Math.sqrt(BODY.upperArm**2-(elbowY-shoulder.y)**2),along=(r*r-forePlanar**2+d*d)/(2*d),height=Math.sqrt(r*r-along*along);return v(shoulder.x+dx/d*along-dz/d*height,elbowY,shoulder.z+dz/d*along+dx/d*height);};
 const closedElbow=lowerElbow(j.leftShoulder),closedForward=unit(v(wrist.x-closedElbow.x,0,wrist.z-closedElbow.z)),closedPalm=add(add(wrist,mul(closedForward,.05)),v(0,.014-wristY,0)),topWrist=add(wrist,v(0,.080,0)),topElbow=bendJoint(startRight,topWrist,BODY.upperArm,BODY.forearm,v(1,.7,.5)),upper=sub(topElbow,startRight),lower=sub(topWrist,topElbow);
 applyTorsoCurve(pose,{pelvisUp:up,flexion:0,twist:-.65+1.60*a});
 j.leftElbow=lowerElbow(j.leftShoulder);j.leftWrist=wrist;const lowerForward=unit(v(wrist.x-j.leftElbow.x,0,wrist.z-j.leftElbow.z));pose.handContacts={left:{center:add(add(wrist,mul(lowerForward,.05)),v(0,.014-wristY,0)),forward:lowerForward,normal:mul(Y,-1)}};
 const sweep=3.70*a,extended=unit(add(unit(upper),unit(lower))),upperNow=mul(unit(blend(unit(upper),extended,a)),BODY.upperArm),lowerNow=mul(unit(blend(unit(lower),extended,a)),BODY.forearm);j.rightElbow=add(j.rightShoulder,rotateAbout(upperNow,up,sweep));j.rightWrist=add(j.rightElbow,rotateAbout(lowerNow,up,sweep));
 pose.handContacts.right={center:add(j.rightWrist,rotateAbout(sub(add(closedPalm,v(0,.028,0)),topWrist),up,sweep)),forward:rotateAbout(closedForward,up,sweep),normal:rotateAbout(Y,up,sweep)};
 // Keep the supported head looking forward while the thorax opens; the cushion
 // stays fixed instead of following a turning skull or being silently removed.
 pose.headSide=v(0,Math.sqrt(.96),-.2);if(pose.apparatus?.pads)pose.apparatus={...pose.apparatus,pads:pose.apparatus.pads.map(pad=>({...pad,thickness:.055,center:add(pad.center,v(0,dy,0))}))};
 pose.camera={yaw:52,pitch:24,viewBox:'-45 55 470 320'};return pose;
},stages('侧卧屈膝、上臂前伸','上臂打开、胸廓转动','上臂向后延长'),5500);

export const threadTheNeedleStudy=study('thread-the-needle','Thread the Needle','穿针式胸椎旋转','双膝与左掌固定支撑，右臂从左臂后方穿向身体左侧，胸廓随右肩向下转，再回到起始位置。',p=>{
 const a=cycle(p),pose=quadrupedPose();Object.assign(pose,{exactSurfaceContours:true,surfaceFeet:true,shorts:{hipFlexion:true,anchoredWaist:true,continuousYoke:true},localOcclusion:{hips:true,elbows:true}});
 applyTorsoCurve(pose,{pelvisUp:Z,flexion:.70*a,twist:-1.0*a});supportHand(pose,'left',v(-.29,0,.40),v(-1,.1,-.2));
 const center=v(.28-.63*(a+.22*Math.sin(Math.PI*a)),.135,.1),forward=mul(X,-1);arm(pose.joints,'right',sub(center,mul(forward,.05)),v(1,-.3,-1));pose.handContacts!.right={center,forward,normal:mul(Y,-1)};pose.camera={yaw:-44,pitch:26,viewBox:'-20 130 405 235'};return pose;
},stages('右手离地、双膝左掌支撑','右臂向左臂后方伸入','右肩下转、手背朝地'),5200);

export const proneScorpionStudy=study('prone-scorpion','Prone Scorpion','俯卧蝎式转髋','俯卧双臂向两侧支撑；一侧屈膝，骨盆转动把脚带向身体对侧，再还原并换腿，胸肩保持朝向地面。',p=>{
 const t=norm(p),side=t<.5?'right':'left',s=side==='right'?1:-1,a=cycle((t% .5)*2),turn=s*.72*a,hips=v(0,.1253+.06*a,0),pose=groundPose(hips,Z),j=pose.joints;
 const across=rotateAbout(X,Z,turn);j.leftHip=sub(hips,mul(across,.10));j.rightHip=add(hips,mul(across,.10));const uy=-.06*a/.49;applyTorsoCurve(pose,{pelvisUp:v(0,uy,Math.sqrt(1-uy*uy)),flexion:0,twist:-turn});const top=torsoFrameAt(pose,1);j.neck=add(top.center,mul(Z,.115));j.head=add(j.neck,mul(Z,.120));
 for(const[name,sign]of SIDES){const active=name===side,d=active?unit(v(-sign*.60*a*a,.40*a,-1)):mul(Z,-1),knee=add(j[`${name}Hip`],mul(d,BODY.thigh)),shin=active?unit(v(-sign*.85*a*a,Math.sin(1.85*a),-Math.cos(1.85*a))):mul(Z,-1);j[`${name}Knee`]=knee;const radial=unit(sub(Y,mul(shin,dot(Y,shin)))),forward=sub(mul(shin,Math.sqrt(1-.25**2)),mul(radial,.25)),normal=add(mul(shin,.25),mul(radial,Math.sqrt(1-.25**2)));foot(pose,name,add(knee,mul(shin,BODY.shin)),forward,normal);supportHand(pose,name,v(sign*.72,0,.48),v(sign,1,0),v(sign,0,0));}
 pose.camera={yaw:18,pitch:44,viewBox:'-35 90 445 315'};return pose;
},[{phase:0,label:'俯卧、双臂侧撑'},{phase:.22,label:'右膝屈曲、右脚越向左侧'},{phase:.5,label:'还原、准备换腿'},{phase:.72,label:'左膝屈曲、左脚越向右侧'}],6500);
export const rotationMobilityStudies=[sideLyingOpenBookStudy,threadTheNeedleStudy,proneScorpionStudy] as const;
