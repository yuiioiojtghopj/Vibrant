import { add, bendJoint, BODY, mul, sub, v } from './rig.js';
import { body, cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { accessoryPose } from './accessory-upper.js';
import { foot } from './bodyweight-common.js';
import { grip, pad, rod, roller } from './machine-common.js';
import { fixedGrip360 } from './gym360-common.js';

export const gluteKickbackMachineStudy=study('glute-kickback-machine','Glute Kickback Machine','器械后踢腿','胸部固定贴垫、左脚踩稳平台，右脚贴住活动踏板；伸髋并逐渐伸膝，把踏板向后推，骨盆保持朝前，再受控收回。',phase=>{
 const a=cycle(phase),theta=-.24+.79*a,bend=.56-.46*a,up=v(0,Math.cos(.35),Math.sin(.35)),front=v(0,-Math.sin(.35),Math.cos(.35)),hips=v(0,1.14,0),footPathJoint=add(add(hips,v(.10,0,0)),mul(v(0,-Math.cos(theta),-Math.sin(theta)),BODY.thigh)),ankle=add(footPathJoint,mul(v(0,-Math.cos(theta-bend),-Math.sin(theta-bend)),BODY.shin)),p=accessoryPose(body(hips,up,[v(-.16,.29,0),ankle]));
 const angle=.55+.35*a,forward=v(0,-Math.sin(angle),Math.cos(angle)),normal=v(0,Math.cos(angle),Math.sin(angle));foot(p,'left',p.joints.leftAnkle);foot(p,'right',ankle,forward,normal);
 const chest=add(add(hips,mul(up,.35)),mul(front,.1252)),plate=add(sub(ankle,mul(normal,.07)),mul(forward,.06)),mount=sub(plate,mul(normal,.05)),pivot=v(.61,.70,.125),end=v(pivot.x,mount.y,mount.z),joint=bendJoint(pivot,end,.43,.43,v(0,.5,-1)),load=add(pivot,mul(sub(joint,pivot),.70));
 const rods=[rod('base',v(0,.03,-.85),v(0,.03,.85),.025),rod('front-foot',v(-.52,.03,.78),v(.81,.03,.78),.025),rod('rear-foot',v(-.52,.03,-.78),v(.81,.03,-.78),.025),rod('chest-post',v(0,.03,.56),add(chest,mul(front,.055)),.025),rod('pivot-post',v(.99,.03,.125),v(.99,pivot.y,pivot.z),.025),rod('pivot-axle',v(.99,pivot.y,pivot.z),pivot,.022),rod('pivot-foot',v(0,.03,.125),v(.99,.03,.125),.025),rod('drive-arm',pivot,joint,.024),rod('plate-link',joint,end,.024),rod('plate-mount',end,mount,.020),rod('load-pin',load,add(load,v(.30,0,0)),.022)];
 for(const[side,sign]of SIDES){const handle=v(sign*.30,1.40,.55);grip(p,side,handle,X,v(sign,-.2,-.5));fixedGrip360(p,side,X);rods.push(rod(side+'-handle',add(handle,v(-sign*.065,0,0)),add(handle,v(sign*.11,0,0)),.014),rod(side+'-handle-post',v(sign*.41,.03,.55),v(sign*.41,1.40,.55),.024));}
 p.apparatus={pads:[pad('standing-platform',v(-.16,.22,.05),Z,.40,.28,Y,X,.22),pad('chest',chest,up,.36,.30,mul(front,-1),X,.055),pad('moving-footplate',plate,forward,.36,.24,normal,X,.05)],rods,rollers:[roller('pivot',pivot,.06,.05),roller('link-joint',joint,.06,.035)]};p.dumbbells=[{id:'drive-load',center:add(load,v(.18,0,0)),axis:X,halfLength:.035,plateRadius:.15}];p.camera={yaw:112,pitch:13,viewBox:'-85 -5 525 390'};return p;
},stages('左脚支撑、右膝屈曲贴踏板','伸髋并伸膝向后推','腿向后延长、控制收回'),4400);
export const lowerMachine360Studies=[gluteKickbackMachineStudy] as const;
