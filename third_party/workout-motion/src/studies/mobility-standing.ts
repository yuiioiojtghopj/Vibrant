import { add, blend, cross, length, mul, sub, unit, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { arm, body, SIDES, study, Y, Z } from './expansion-common.js';
import { foot } from './bodyweight-common.js';
import { accessoryGrip, accessoryPose } from './accessory-upper.js';
import { rod } from './machine-common.js';
import { applyTorsoCurve } from './torso-curve.js';
import { norm, frac, smooth } from './plyometric-common.js';
import { openHand, restArms } from './mobility-common.js';

function legSwing(phase:number,lateral=false){
 const t=norm(phase),angle=lateral?.55*Math.sin(t*Math.PI*2):.20+.72*Math.sin(t*Math.PI*2),hips=v(0,.925,0),direction=lateral?unit(v(Math.sin(angle),-Math.cos(angle),.24)):v(0,-Math.cos(angle),Math.sin(angle)),ankle=add(add(hips,v(.10,0,0)),mul(direction,.847)),pose=accessoryPose(body(hips,Y,[v(-.15,.07,0),ankle]));
 foot(pose,'left',v(-.15,.07,0));const normal=lateral?mul(direction,-1):v(0,Math.cos(angle*.5),-Math.sin(angle*.5)),forward=lateral?unit(sub(Z,mul(normal,normal.z))):v(0,Math.sin(angle*.5),Math.cos(angle*.5));foot(pose,'right',ankle,forward,normal);
 restArms(pose);const center=v(-.54,1.22,.22);accessoryGrip(pose,'left',center,Y,v(-1,-.4,.1));delete pose.handContacts!.left;
 pose.apparatus={rods:[rod('support-post',v(-.54,.025,.22),v(-.54,1.46,.22)),rod('support-base',v(-.74,.025,.22),v(-.34,.025,.22))]};pose.camera=lateral?{yaw:15,pitch:10,viewBox:'-40 -15 445 380'}:{yaw:66,pitch:10,viewBox:'-45 -15 450 380'};return pose;
}
export const supportedFrontBackLegSwingStudy=study('supported-front-back-leg-swing','Supported Front-to-back Leg Swing','扶架前后摆腿','左手扶架、左脚站稳，右腿从髋部向前后连续摆动，膝保持微屈，躯干稳定。',p=>legSwing(p),[{phase:0,label:'单脚站稳、开始摆腿'},{phase:.25,label:'向前摆起'},{phase:.5,label:'经过身体下方'},{phase:.75,label:'向后摆起'}],2800);
export const supportedLateralLegSwingStudy=study('supported-lateral-leg-swing','Supported Lateral Leg Swing','扶架侧向摆腿','左手扶架、左脚站稳，右腿在支撑腿前方从内向外摆动，保持骨盆正对前方。',p=>legSwing(p,true),[{phase:0,label:'单脚站稳'},{phase:.25,label:'向外侧摆起'},{phase:.5,label:'经过身前'},{phase:.75,label:'跨向身体内侧'}],3000);

/** Walking coordinates follow a .60 m stride; each stance sole is world-fixed. */
function hugStep(phase:number){const t=norm(phase);if(t<.60)return v(0,.07,.134-.60*t);const s=(t-.60)/.40,e=s*s*(3-2*s);return v(0,.07+.65*Math.sin(Math.PI*s)**2,-.226+.36*e-.24*(2*s*s*s-3*s*s+s)+.246*Math.sin(Math.PI*s)**2);}
export const walkingKneeHugStudy=study('walking-knee-hug','Walking Knee Hug','行进抱膝','连续向前迈步，摆动腿抬高时双手轻抱小腿上端，松手落脚后换边；镜头随身体前进。',p=>{
 const t=norm(p),ankles:[Vec3,Vec3]=[add(hugStep(t),v(-.105+.081*Math.sin(Math.PI*frac(t,.60,1))**2,0,0)),add(hugStep(t+.5),v(.105-.081*Math.sin(Math.PI*frac(norm(t+.5),.60,1))**2,0,0))],sway=-Math.sin(2*Math.PI*(t-.05)),shift=sway*(1.48-.48*sway*sway),pose=accessoryPose(body(v(.105*shift,.866,.041*Math.cos(4*Math.PI*(t-.085))-.030),Y,ankles,Z));
 for(const[i,[side]]of SIDES.entries())foot(pose,side,ankles[i]);
 const left=norm(t)>.6,right=norm(t+.5)>.6,active=left?'left':'right',s=left?(t-.6)/.4:right?(norm(t+.5)-.6)/.4:0,w=(left||right)?smooth(frac(Math.min(s,1-s),.105,.46)):0,knee=pose.joints[`${active}Knee`],lean=(left||right)?Math.sin(Math.PI*s)**4:0;
 applyTorsoCurve(pose,{pelvisUp:unit(v(.082*shift,1,.20*lean)),flexion:0});
 const shin=unit(sub(pose.joints[`${active}Ankle`],knee)),across=unit(sub(v(1,0,0),mul(shin,shin.x)));
 for(const[side,sign]of SIDES){const shoulder=pose.joints[`${side}Shoulder`],rest=add(shoulder,v(sign*.10,-.42,.10)),radial=add(mul(across,sign*.8),mul(cross(shin,across),.60)),target=add(add(knee,mul(shin,.025)),mul(radial,.08686));
   const toward=sub(add(blend(rest,target,w),mul(radial,w*(.42*(1-w)+.037*smooth(frac(Math.abs(s-.50),0,.09))))),shoulder),span=length(toward);
   // Approach from outside while the knee rises into reach.
   const reach=span<.535?span:.535+.053*Math.tanh((span-.535)/.053);
   arm(pose.joints,side,add(shoulder,mul(unit(toward),reach)),v(sign,-.2,.3));
   openHand(pose,side,unit(blend(v(0,-1,.1),shin,w)),blend(v(sign,0,0),radial,w));
 }
 pose.camera={yaw:54,pitch:11,viewBox:'-30 -10 425 380'};return pose;
},[{phase:0,label:'落脚换边'},{phase:.30,label:'抱住右侧抬膝'},{phase:.50,label:'右脚落地、换边'},{phase:.80,label:'抱住左侧抬膝'}],5600);
export const standingMobilityStudies=[supportedFrontBackLegSwingStudy,supportedLateralLegSwingStudy,walkingKneeHugStudy] as const;
