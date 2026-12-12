import { add, dot, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { arm, body, SIDES, study, X, Y, Z } from './expansion-common.js';
import { grip, pad, rod, roller } from './machine-common.js';
import { farmersWalkStudy } from './carries.js';
import { accessoryPose } from './accessory-upper.js';
import { frac, frame, hermite, jumpPose, norm, plant, smooth, turn } from './plyometric-common.js';

function sledPose(p:number,backward:boolean):StudyPose {
 const t=norm(p),base=farmersWalkStudy.pose(backward?norm(-t):t),ankles:[Vec3,Vec3]=[base.joints.leftAnkle,base.joints.rightAnkle],hips=v(0,.84+.005*Math.cos(t*4*Math.PI),backward?-.02:-.10),lean=backward?-.14:.53,pose=accessoryPose(body(hips,v(0,Math.cos(lean),Math.sin(lean)),ankles));
 const z=backward?1.55:1.03,handles:Vec3[]=[];
 for(const[side,s]of SIDES){const h=v(s*.28,backward?1.10:1.03,backward?.45:.63);grip(pose,side,h,backward?Z:Y,v(s,-.4,0));handles.push(h);}
 pose.apparatus={rods:SIDES.flatMap(([side,s])=>[rod(side+'-runner',v(s*.34,.025,z-.40),v(s*.34,.025,z+.40),.025),rod(side+'-front-bridge',v(-.34,.065,z+.22),v(.34,.065,z+.22),.026),rod(side+'-rear-bridge',v(-.34,.065,z-.22),v(.34,.065,z-.22),.026)]),rollers:[0,1,2].map(i=>roller('sled-plate-'+i,v(0,.13+i*.034,z),.034,.22,Y))};
 pose.apparatus.pads=[pad('sled-load-deck',v(0,.113,z),Z,.44,.44,Y,X,.022)];
 pose.apparatus.rods=[...pose.apparatus.rods!,rod('load-pin',v(0,.091,z),v(0,.27,z),.018),rod('push-post-bridge',v(-.34,.05,z-.40),v(.34,.05,z-.40),.018)];
 if(backward)pose.apparatus.cables=handles.map((h,i)=>({id:'drag-strap-'+i,a:h,b:v(i? .28:-.28,.091,z-.22)}));
 else pose.apparatus.rods=[...pose.apparatus.rods!,...SIDES.map(([side,s])=>rod(side+'-push-post',v(s*.28,.06,z-.40),v(s*.28,1.24,z-.40),.022))];
 pose.groundContacts=[];pose.camera={yaw:66,pitch:12,viewBox:'-85 -5 560 375'};return pose;
}
export const sledPushStudy=study('sled-push','Sled Push','雪橇推行','双手固定握住高把手，前倾躯干，以交替步伐推动雪橇和片组一起前进；镜头随行。',p=>sledPose(p,false),[{phase:0,label:'左脚蹬地、右脚迈步'},{phase:.25,label:'连续推动雪橇'},{phase:.5,label:'右脚蹬地、左脚迈步'}],2100);
export const backwardSledDragStudy=study('backward-sled-drag','Backward Sled Drag','倒退拖雪橇','面对雪橇、双手持拉带，双臂稳定；左右脚交替向后走，拉带持续绷紧带动雪橇。',p=>sledPose(p,true),[{phase:0,label:'面对雪橇、拉带绷紧'},{phase:.25,label:'一腿后退蹬地'},{phase:.5,label:'换腿连续后退'}],2200);
export const medicineBallSlamStudy=study('medicine-ball-slam','Medicine-ball Slam','药球砸地','举球过顶后向下砸出，软球离手落地停稳；屈髋膝重新拾球，再站起进入下一次。',p=>{
 const t=norm(p),r=.12;let hipY=.925,hipZ=0,lean=.03,ball=v(0,1.21,.40),held=true;
 if(t<.22){const a=smooth(t/.22);ball=v(0,1.21+.69*a,.40-.04*a);}
 else if(t<.36){const a=smooth(frac(t,.22,.36));hipY-=.215*a;hipZ=-.10*a;lean+=.47*a;ball=v(0,hermite(1.90,.82,0,(r-.82+9.81*.184**2/2)/.184,frac(t,.22,.36),.14*4.6),.36+.14*a);}
 else if(t<.58){const a=smooth(frac(t,.36,.58));hipY=.71-.28*a;hipZ=-.10-.05*a;lean=.50+.63*a;const seconds=Math.min(t-.36,.04)*4.6,fall=.184,velocity=(r-.82+9.81*fall*fall/2)/fall;ball=v(0,t<.40?.82+velocity*seconds-9.81*seconds*seconds/2:r,.50);held=false;}
 else if(t<.67){hipY=.43;hipZ=-.15;lean=1.13;ball=v(0,r,.50);}
 else {const a=smooth(frac(t,.67,1));hipY=.43+.495*a;hipZ=-.15*(1-a);lean=1.13-1.10*a;ball=v(0,r+1.09*a,.50-.10*a);}
 const pose=accessoryPose(body(v(0,hipY,hipZ),v(0,Math.cos(lean),Math.sin(lean)),[v(-.24,.07,0),v(.24,.07,0)]));
 let handBall=ball;if(!held){const sh=mul(add(pose.joints.leftShoulder,pose.joints.rightShoulder),.5),free=add(sh,v(0,-.46,.25));const leave=smooth(frac(t,.36,.43)),gather=smooth(frac(t,.50,.58));handBall=v(0,hermite(.82,free.y,(r-.82+9.81*.184**2/2)/.184,0,frac(t,.36,.43),.07*4.6),.50+(free.z-.50)*leave);handBall=add(mul(handBall,1-gather),mul(v(0,r,.50),gather));}
 for(const[side,s]of SIDES){const normal=v(s,0,0),center=add(handBall,mul(normal,r+.014)),wrist=add(add(center,mul(Z,-.05)),mul(normal,.024));arm(pose.joints,side,wrist,v(s,-.15,.1));(pose.handContacts??={})[side]={center,normal,forward:Z};}
 pose.balls=[{id:'slam',center:ball,radius:r,rotation:t*0}];pose.camera={yaw:62,pitch:12,viewBox:'-40 -45 450 415'};return pose;
},[{phase:0,label:'身前持球'},{phase:.22,label:'举球过顶'},{phase:.36,label:'向下释放'},{phase:.40,label:'球落地停稳'},{phase:.60,label:'深蹲重新拾球'},{phase:.85,label:'持球站起'}],4600);
export const landmineRotationStudy=study('landmine-rotation','Landmine Rotation','地雷杆转体','双手握固定长度杠杆的自由端，采用较高、较小幅度的身前转体变式；杠端在身前左右两侧之间移动，髋和躯干转向、脚跟配合转动。',p=>{
 const q=norm(p),u=-Math.cos(2*Math.PI*q),heading=.35*u,flats:[Vec3,Vec3]=[v(-.23,.07,0),v(.23,.07,0)],f=plant({...frame(v(.06*u,.93,0),flats,.04,.1,.3),heading,footHeadings:[heading,heading]},flats,[-.25,-.25]);
 const forward=turn(v(0,Math.sin(-.25),Math.cos(-.25)),heading),normal=turn(v(0,Math.cos(-.25),-Math.sin(-.25)),heading);f.ankles=flats.map(flat=>sub(add(flat,v(0,-.07,.19)),add(mul(forward,.19),mul(normal,-.07)))) as [Vec3,Vec3];
 const pose=jumpPose(f),pivot=v(0,.06,1.60),tipX=.31*u,tipY=1.30+.10*(1-u*u),tip=v(tipX,tipY,pivot.z-Math.sqrt(1.75**2-tipX**2-(tipY-pivot.y)**2)),axis=unit(sub(tip,pivot));
 pose.landmine={pivot,tip,plateRadius:.14,hand:'right',orthogonalFrame:true};for(const[side,s]of SIDES){const center=add(tip,mul(axis,s*.045-.07)),toward=sub(pose.joints[`${side}Shoulder`],center),radial=unit(sub(toward,mul(axis,dot(toward,axis))));arm(pose.joints,side,add(center,mul(radial,.06)),turn(v(s,0,1),heading));(pose.handholds??={})[side]={center,axis,grip:'neutral'};}pose.camera={yaw:30,pitch:13,viewBox:'-65 -20 490 390'};return pose;
},[{phase:0,label:'身前一侧握杆'},{phase:.25,label:'经身前转向'},{phase:.50,label:'转到身前另一侧'},{phase:.75,label:'转回'}],5000);
export const movingAccessoryStudies=[sledPushStudy,backwardSledDragStudy,medicineBallSlamStudy,landmineRotationStudy] as const;
