import { add, mul, v } from './rig.js';
import { cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { grip, pad, rod, roller, stackPlates, tower } from './machine-common.js';
import { applyTorsoCurve, rotateAbout } from './torso-curve.js';
import { fixedGrip360, seatContact360, seated360 } from './gym360-common.js';

export const rotaryTorsoMachineStudy=study('rotary-torso-machine','Rotary Torso Machine','器械躯干旋转','坐稳并让固定挡垫约束大腿，双脚保持踩地；双手扶住活动把手，胸廓向右旋转后受控回到正前方，骨盆与膝盖保持朝前。',phase=>{
 const a=cycle(phase),angle=.90*a,p=seated360(0,.64,false),clampY=seatContact360(p,.12,.28,.23,true)+.0002,turn=(q:ReturnType<typeof v>)=>rotateAbout(q,Y,angle),lift=.20*angle;
 applyTorsoCurve(p,{pelvisUp:Y,flexion:0,twist:angle});
 const drum=v(0,1.95,0),hub=v(0,1.85,0),top=v(-.81,1.91,.20),rods=[...p.apparatus!.rods!,...tower(-.85,.20,1.91).filter(r=>!r.id.startsWith('weight-')&&r.id!=='tower-top'),rod('tower-top',v(-.98,1.91,.08),v(-.72,1.91,.08)),rod('tower-left-cap',v(-.98,1.91,.20),v(-.98,1.91,.08)),rod('tower-right-cap',v(-.72,1.91,.20),v(-.72,1.91,.08)),rod('hub-axle',hub,drum),rod('overhead-cross',v(-.72,1.95,-.65),v(.72,1.95,-.65),.026),rod('drum-support',v(0,1.95,-.65),drum,.025)],pads=[...p.apparatus!.pads!,pad('thigh-clamp',v(0,clampY,.20),Z,.16,.46,mul(Y,-1),X,.055),...stackPlates(-.85,.20,lift).map((plate,i)=>({...plate,center:v(-.85,.17+i*.028+lift,.20)}))],rollers=[roller('rotary-drum',drum,.06,.20,Y),roller('stack-guide',top,.05,.04,Z)],cables=[{id:'stack-line',a:v(-.85,.31+lift,.20),b:add(top,v(-.04,0,0))},{id:'guide-to-drum',a:add(top,v(0,.04,0)),b:add(drum,v(0,0,.20))}];
 for(const[side,sign]of SIDES){const handle=turn(v(sign*.30,1.13,.38)),end=turn(v(sign*.57,1.13,.38)),high=turn(v(sign*.57,1.85,.38));grip(p,side,handle,turn(X),turn(v(sign,.2,-.5)));fixedGrip360(p,side,turn(X));
  rods.push(rod(side+'-rear-frame',v(sign*.72,.03,-.65),v(sign*.72,1.95,-.65),.026),rod(side+'-clamp-post',v(sign*.34,.03,.20),v(sign*.34,clampY+.055,.20),.022),rod(side+'-clamp-mount',v(sign*.34,clampY+.055,.20),v(sign*.20,clampY+.055,.20),.02),rod(side+'-rotating-boom',hub,high,.024),rod(side+'-rotating-post',high,end,.022),rod(side+'-handle',end,add(handle,mul(turn(X),-sign*.065)),.014));
 }
 for(let i=0;i<16;i++){const at=(q:number)=>add(top,v(-.04*Math.sin(q),.04*Math.cos(q),0));cables.push({id:'guide-wrap-'+i,a:at(i*Math.PI/32),b:at((i+1)*Math.PI/32)});}
 rods.push(rod('guide-mount',top,v(-.81,1.91,.08),.014));
 // The .20 m drum takes up angle*.20 m of cable as the connected stack rises.
 for(let i=0;i<24;i++){const at=(q:number)=>add(drum,v(.20*Math.sin(q),0,.20*Math.cos(q)));cables.push({id:'drum-wrap-'+i,a:at(angle*i/24),b:at(angle*(i+1)/24)});}
 rods.push(rod('drum-anchor',drum,add(drum,turn(v(0,0,.20))),.012));p.apparatus={pads,rods,rollers,cables};p.camera={yaw:35,pitch:13,viewBox:'-85 -15 535 400'};return p;
},stages('固定双膝、正面握柄','骨盆稳定、胸廓向右转','转到舒适幅度后受控回正'),4800);
export const rotationMachine360Studies=[rotaryTorsoMachineStudy] as const;
