import { supportedStep } from './weight-transfer.js';
import { routeStation } from './cable-common.js';
import { add, bendJoint, BODY, dot, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { arm, body, cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { cableStation, idleArm } from './cable-common.js';
import { foot, supportHand } from './bodyweight-common.js';
import { grip, pad, rod, roller } from './machine-common.js';
import { sidePlankStudy } from './bodyweight-floor.js';
import { accessoryPose } from './accessory-upper.js';
import { frac, norm, smooth } from './plyometric-common.js';

export const goodMorningStudy=study('good-morning','Barbell Good Morning','杠铃早安式','杠铃固定在上背，膝微屈；髋向后移动并前倾躯干，再伸髋站起。',p=>{
 const a=cycle(p),lean=.05+1.0*a,up=v(0,Math.cos(lean),Math.sin(lean)),front=v(0,-Math.sin(lean),Math.cos(lean)),hips=v(0,.925-.11*a,-.28*a),pose=accessoryPose(body(hips,up,[v(-.18,.07,0),v(.18,.07,0)]));
 const center=add(add(hips,mul(up,.495)),mul(front,-.073));pose.bar={center,halfLength:.83,plateRadius:.19,support:'upper-back',depthPolicy:'physical'};
 for(const[side,sign]of SIDES)grip(pose,side,add(center,v(sign*.45,0,0)),X,v(sign,-1,-.3));pose.camera={yaw:65,pitch:12,viewBox:'-40 0 440 355'};return pose;
},stages('上背承杆站立','膝微屈、髋向后折叠','俯身后伸髋返回'),4400);
export const nordicHamstringCurlStudy=study('nordic-hamstring-curl','Nordic Hamstring Curl','北欧腿弯举','膝跪软垫、足端固定，肩髋膝近成直线向前下放，双掌接地辅助推回。',p=>{
 const t=norm(p),a=t<.56?smooth(t/.56):t<.64?1:1-smooth(frac(t,.64,1)),angle=.035+1.095*a,up=v(0,Math.cos(angle),Math.sin(angle)),knees=[v(-.10,.08,0),v(.10,.08,0)],hips=add(v(0,.08,0),mul(up,BODY.thigh)),ankles:[Vec3,Vec3]=[v(-.10,.12,-Math.sqrt(BODY.shin**2-.04**2)),v(.10,.12,-Math.sqrt(BODY.shin**2-.04**2))];
 const pose=accessoryPose(body(hips,up,ankles));for(const[i,[side,sign]]of SIDES.entries()){pose.joints[`${side}Knee`]=knees[i];foot(pose,side,ankles[i],mul(Z,-1),Y);const sh=pose.joints[`${side}Shoulder`],u=smooth(frac(angle,1.0,1.04)),surface=add(mul(add(sh,v(sign*.03,-.538,.15)),1-u),mul(v(sign*.23,0,1.02),u));supportHand(pose,side,surface,v(sign*.3,.15,-.8));}
 pose.apparatus={pads:[pad('knee-mat',v(0,.0345,.025),Z,.09,.55,Y,X,.025)],rollers:[roller('ankle-restraint',v(0,.203,ankles[0].z),.43,.06)],rods:[rod('restraint-left',v(-.28,.025,-.42),v(-.28,.20,-.42)),rod('restraint-right',v(.28,.025,-.42),v(.28,.20,-.42)),rod('restraint-crossbar',v(-.28,.20,-.42),v(.28,.20,-.42))]};pose.camera={yaw:68,pitch:15,viewBox:'-65 70 460 290'};return pose;
},[{phase:0,label:'跪立、足端固定'},{phase:.32,label:'整身向前下放'},{phase:.56,label:'双掌接地'},{phase:.70,label:'手推辅助返回'}],5400);
export const copenhagenPlankStudy=study('copenhagen-plank','Short-lever Copenhagen Plank','短杠杆哥本哈根支撑','下侧前臂撑地，上侧膝和近膝小腿压住凳面，抬起骨盆静持，下腿悬空。',()=>{
 const pose=sidePlankStudy.pose(0),j=pose.joints,up=unit(sub(mul(add(j.leftShoulder,j.rightShoulder),.5),mul(add(j.leftHip,j.rightHip),.5)));
 j.rightKnee=sub(j.rightHip,mul(up,BODY.thigh));foot(pose,'right',add(j.rightKnee,mul(unit(v(1,.34,0)),BODY.shin)),mul(Z,-1),Y);
 const low=unit(add(mul(up,-.70),mul(X,.714)));j.leftKnee=add(j.leftHip,mul(low,BODY.thigh));foot(pose,'left',add(j.leftKnee,mul(unit(v(.9,-.1,-.45)),BODY.shin)),mul(Z,-1),Y);
 const h=j.rightKnee.y-.03225,center=add(j.rightKnee,v(.14,-.03225,0));pose.apparatus={pads:[pad('copenhagen-bench',center,X,.48,.31,Y,Z,.065)],rods:[rod('bench-leg-a',v(center.x-.17,.03,center.z),v(center.x-.17,h-.065,center.z)),rod('bench-leg-b',v(center.x+.17,.03,center.z),v(center.x+.17,h-.065,center.z)),rod('bench-foot-a',v(center.x-.17,.025,center.z-.20),v(center.x-.17,.025,center.z+.20)),rod('bench-foot-b',v(center.x+.17,.025,center.z-.20),v(center.x+.17,.025,center.z+.20))]};pose.surfaceFeet=true;pose.exactSurfaceContours=true;pose.localOcclusion={hips:true,elbows:true};pose.camera={yaw:58,pitch:20,viewBox:'-30 90 430 270'};return pose;
},[{phase:0,label:'前臂与上侧膝稳定支撑'}],4200,true);
function cuff(pose:StudyPose,anchor:Vec3){const j=pose.joints,axis=unit(sub(j.rightKnee,j.rightAnkle)),center=add(j.rightAnkle,mul(axis,.07)),r=sub(anchor,center),outward=unit(sub(r,mul(axis,dot(r,axis))));pose.apparatus={...pose.apparatus,rollers:[...pose.apparatus?.rollers??[],roller('ankle-cuff',center,.07,.045,axis)],cables:[...pose.apparatus?.cables??[],{id:'ankle-cable',a:anchor,b:add(center,mul(outward,.045))}]};}
export const standingCableHipAdductionStudy=study('standing-cable-hip-adduction','Standing Cable Hip Adduction','站姿绳索髋内收','右侧踝带接低位滑轮，左脚固定并扶架；右腿从外侧向内跨过身体中线，保持骨盆稳定。',p=>{
 const a=cycle(p),angle=.35-.65*a,hips=v(0,.925,0),leg=unit(v(Math.sin(angle),-Math.cos(angle),.26)),ankle=add(add(hips,v(.10,0,0)),mul(leg,.85)),pose=accessoryPose(body(hips,Y,[v(-.15,.07,0),ankle]));foot(pose,'right',ankle,unit(sub(Z,mul(leg,dot(Z,leg)))),mul(leg,-1));const anchor=v(.95,.13,.45);cableStation(pose,'adduction',anchor,1.75);cuff(pose,anchor);const handle=v(.67,1.25,.32);grip(pose,'right',handle,Y,v(1,-.3,.2));pose.apparatus!.rods=[...pose.apparatus!.rods!,rod('support-grip',add(handle,v(0,-.09,0)),add(handle,v(0,.09,0))),rod('support-brace',v(.95,1.34,.45),add(handle,v(0,.09,0)))];idleArm(pose,'left');pose.camera={yaw:20,pitch:10,viewBox:'-35 -10 450 370'};return routeStation(pose);
},stages('工作腿在外侧','腿向内跨过中线','保持骨盆水平'),3900);
export const standingCableHipFlexionStudy=study('standing-cable-hip-flexion','Standing Cable Hip Flexion','站姿绳索屈髋抬膝','背后低滑轮连接右踝，左腿支撑、一手扶架；右膝向前上方抬起，再控制放回。',p=>{
 const a=cycle(p),angle=.20+1.28*a,knee=add(v(.10,.925,0),mul(v(0,-Math.cos(angle),Math.sin(angle)),BODY.thigh)),shinAngle=.25+.05*a,ankle=add(knee,mul(v(0,-Math.cos(shinAngle),-Math.sin(shinAngle)),BODY.shin)),pose=accessoryPose(body(v(0,.925,0),Y,[v(-.16,.07,0),ankle]));pose.joints.rightKnee=knee;foot(pose,'right',ankle,Z,Y);const anchor=v(.27,.13,-.70);cableStation(pose,'flexion',anchor,1.65);cuff(pose,anchor);const handle=v(-.52,1.24,.20);grip(pose,'left',handle,Y,v(-1,-.3,0));idleArm(pose,'right');pose.apparatus!.rods=[...pose.apparatus!.rods!,rod('support-post',v(-.52,.025,.20),v(-.52,1.43,.20)),rod('support-base',v(-.72,.025,.20),v(-.32,.025,.20))];pose.camera={yaw:66,pitch:10,viewBox:'-30 -10 440 375'};return routeStation(pose);
},stages('踝带连接后方滑轮','膝向前上方抬起','髋屈顶端停稳'),3900);
export const bandLateralWalkStudy=study('band-lateral-walk','Band Lateral Walk','弹力带侧向行走','踝上套带，髋膝微屈；一脚向侧方迈出后另一脚跟进，保持带张力并交替方向。',p=>{
 const t=norm(p)*4, step=Math.floor(t), sign=step<2?1:-1, lead=sign===1?1:0;
 const moving=step%2===0?lead:1-lead;
 const origin=step<2?0:.25, half=.205, travel=.25;
 const pair:[Vec3,Vec3]=[v(origin-half,.07,0),v(origin+half,.07,0)];
 if(step%2)pair[lead].x+=sign*travel;
 const {feet,hip,up}=supportedStep(pair,moving,add(pair[moving],v(sign*travel,0,0)),t-step,.07,.69);
 const pose=accessoryPose(body(hip,up,feet));
 for(const[side,s]of SIDES)arm(pose.joints,side,add(pose.joints[`${side}Shoulder`],v(-s*.10,-.24,.27)),v(s,-1,.1));
 const centers=feet.map((f,i)=>add(f,mul(unit(sub(pose.joints[i?'rightKnee':'leftKnee'],f)),.10)));pose.apparatus={cables:[{id:'band-front',a:add(centers[0],v(0,0,.045)),b:add(centers[1],v(0,0,.045))},{id:'band-back',a:add(centers[0],v(0,0,-.045)),b:add(centers[1],v(0,0,-.045))}],rollers:centers.map((c,i)=>roller('band-cuff-'+i,c,.035,.045,unit(sub(pose.joints[i?'rightKnee':'leftKnee'],feet[i]))))};pose.camera={yaw:20,pitch:9,viewBox:'-35 0 445 360'};return pose;
},[{phase:0,label:'微蹲、带保持张力'},{phase:.25,label:'右脚侧迈后左脚跟进'},{phase:.50,label:'右侧站稳'},{phase:.75,label:'向左迈回'}],6000);
export const clamshellStudy=study('clamshell','Clamshell','侧卧蚌式开合','侧卧屈膝，双脚后跟保持相接，上侧膝绕髋向上打开；骨盆不向后翻滚。',p=>{
 const a=cycle(p),across=v(0,Math.sqrt(.96),-.2),up=v(0,.2,Math.sqrt(.96)),hips=v(0,.210,0),j={} as StudyPose['joints'],shoulders=add(hips,mul(up,BODY.torso)),pose=accessoryPose();pose.joints=j;
 j.neck=add(shoulders,mul(up,.115));j.head=add(shoulders,mul(up,.235));
 for(const[side,sign]of SIDES){j[`${side}Hip`]=add(hips,mul(across,sign*.10));j[`${side}Shoulder`]=add(shoulders,mul(across,sign*.20));const forward=side==='left'?X:v(Math.cos(.20),Math.sin(.20),0),lateral=v(-forward.y,forward.x,0),ankle=side==='left'?v(.08,.080,-.56):add(v(.015,.123,-.56),add(mul(forward,.065),mul(lateral,.043))),hip=j[`${side}Hip`],pole=side==='left'?X:unit(v(Math.cos(.85*a),Math.sin(.85*a),0));j[`${side}Knee`]=bendJoint(hip,ankle,BODY.thigh,BODY.shin,pole);foot(pose,side,ankle,forward,Z);}
 // The lower arm extends on the floor beside the head; the top palm stabilises in front.
 arm(j,'left',v(.30,.056,.81),v(.8,1,.1));pose.handContacts={left:{center:v(.35,.014,.81),forward:X,normal:Y}};supportHand(pose,'right',v(.32,0,.40),v(.9,.1,0));pose.apparatus={pads:[pad('head-cushion',v(0,.2762,.72),Z,.26,.24,Y,X,.2762)]};pose.camera={yaw:55,pitch:24,viewBox:'-15 135 410 225'};return pose;
},stages('侧卧屈膝、双脚相接','上膝向上打开','骨盆保持稳定'),4300);
export const lowerAccessoryStudies=[goodMorningStudy,nordicHamstringCurlStudy,copenhagenPlankStudy,standingCableHipAdductionStudy,standingCableHipFlexionStudy,bandLateralWalkStudy,clamshellStudy] as const;
