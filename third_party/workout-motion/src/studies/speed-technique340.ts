import { add, blend, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { study } from './expansion-common.js';
import { between, flightVelocity, frac, frame, hermite, hermitePoint, jumpPose, launch, norm, plant, smooth } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
import { contactFlight, openJumpArms } from './plyometric320-common.js';
import { rod } from './machine-common.js';

function show(f:JumpFrame,offset:Vec3,spacing=.4){const p=openJumpArms(jumpPose(f,offset,{yaw:-64,pitch:12,viewBox:'25 0 400 370'}));p.apparatus={rods:Array.from({length:33},(_,i)=>{const z=(i-16)*spacing-offset.z;return rod('track-mark-'+(i-16),v(-.55,.003,z),v(-.40,.003,z),.003);})};return p;}
export const aMarchStudy=study('a-march','A March','A式行进抬膝','以行走节奏交替抬膝，摆动脚保持脚尖回勾，再主动落到身体下方；每一步始终有另一脚支撑，不做腾空跳步。',phase=>{
 const p=norm(phase),step=Math.floor(p*2),q=p*2-step,feet:[Vec3,Vec3]=[v(-.072,.07,-.40),v(.072,.07,0)];if(step===1)feet[0].z=.40;const side=step as 0|1,from=feet[side],to=v(from.x,.07,(step+1)*.4);const swing=frac(q,.18,.82);
 feet[side]=blend(from,to,smooth(swing));feet[side].y+=.45*Math.sin(Math.PI*swing)**2;feet[side].z+=.22*Math.sin(Math.PI*swing)**2;
 const weight=.048*Math.sin(2*Math.PI*p);
 const f=frame(v(weight,.863+.036*Math.sin(Math.PI*q)**2,-.20+.80*p),feet,.04,.25,1.05);f.arms=[.25-.50*Math.sin(2*Math.PI*p),.25+.50*Math.sin(2*Math.PI*p)];f.pitches[side]=.16*Math.sin(Math.PI*swing)**2;return show(f,v(0,0,-.20+.80*p));
},[{phase:0,label:'右脚承重'},{phase:.25,label:'左膝上提脚尖回勾'},{phase:.50,label:'左脚主动落地'},{phase:.75,label:'右膝上提换侧'}],1600);

/** Low step-hop rhythm: land again on the hopping foot before the opposite step. */
export function technicalSkip340Frame(phase:number,bSkip=false):{f:JumpFrame;offset:Vec3}{
 const p=norm(phase),half=p<.5?0:1,t=(p*2-half)*.70,z=half*.40;
 const initial:[Vec3,Vec3]=[v(-.12,.07,z),v(.12,.20,z-.12)],landFeet:[Vec3,Vec3]=[v(-.12,.07,z+.15),v(.12,.38,z+.39)];
 const start=frame(v(0,.90,z-.02),initial,.035,.25,1.05),take=plant(frame(v(0,.95,z+.04),initial,.035,.25,1.05),initial,[-.32,0]);take.ankles[1]=v(.12,.48,z+.30);
 const land=plant(frame(v(0,.90,z+.11),landFeet,.035,.25,1.05),landFeet,[-.12,0]);
 const transferFeet:[Vec3,Vec3]=[v(-.12,.07,z+.15),v(.12,.07,z+.40)],transfer=frame(v(0,.83,z+.28),transferFeet,.05,.25,1.05),end=frame(v(0,.90,z+.38),[v(-.12,.20,z+.28),transferFeet[1]],.035,.25,1.05),velocity=flightVelocity(take,land,.22);let f:JumpFrame;
 if(t<.16){f=launch(start,take,t/.16,.16,velocity,initial);f.ankles[1]=blend(initial[1],take.ankles[1],smooth(t/.16));}
 else if(t<.38){const q=frac(t,.16,.38);f=contactFlight(take,land,q,.22,.025);if(bSkip){const extension=Math.sin(Math.PI*q)**2;f.ankles[1]=blend(f.ankles[1],add(f.hip,v(.12,-.10,.78)),extension);}}
 else if(t<.56){const q=frac(t,.38,.56);f=between(land,transfer,q);f.hip=hermitePoint(land.hip,transfer.hip,add(velocity,v(0,-9.81*.22,0)),v(0,0,0),q,.18);f=plant(f,[v(-.12,.07,z+.15),f.ankles[1]],[f.pitches[0],0]);}
 else {const q=frac(t,.56,.70);f=between(transfer,end,q);f.ankles[0].y+=.035*Math.sin(Math.PI*q)**2;f.ankles[1]=transferFeet[1];}
 if(half===1){f.ankles=[{...f.ankles[1],x:-f.ankles[1].x},{...f.ankles[0],x:-f.ankles[0].x}];f.pitches=[f.pitches[1],f.pitches[0]];}
 const swing=.50*Math.cos(2*Math.PI*p);f.arms=[.25+swing,.25-swing];f.elbows=[1.05,1.05];return {f,offset:v(0,0,.80*p)};
}
export const aSkipStudy=study('a-skip','A Skip','A式跳步','低幅迈步接同脚小跳并接回，另一膝上提；随后换侧重复，呈现技术跳步节奏，区别于追求更高腾空的跨跳。',p=>{const {f,offset}=technicalSkip340Frame(p);return show(f,offset);},[{phase:0,label:'左脚迈入承重'},{phase:.16/1.4,label:'同脚小跳离地'},{phase:.27/1.4,label:'低幅跳步抬膝'},{phase:.38/1.4,label:'同脚再次接地'},{phase:.56/1.4,label:'另一脚迈入'},{phase:.50,label:'换侧准备'}],1400);
export const bSkipStudy=study('b-skip','B Skip','B式跳步','先做抬膝跳步，再向前展开摆动侧小腿，随后把脚主动回扫落向身体下方；同脚小跳接回后再换侧。',p=>{const {f,offset}=technicalSkip340Frame(p,true);return show(f,offset);},[{phase:0,label:'迈入准备'},{phase:.16/1.4,label:'抬膝小跳'},{phase:.27/1.4,label:'小腿向前展开'},{phase:.38/1.4,label:'同脚接回并回扫'},{phase:.56/1.4,label:'摆动脚落地'},{phase:.50,label:'换侧重复'}],1400);

export const straightLegRunStudy=study('straight-leg-run','Straight-leg Run','直腿跑','保持躯干直立，用较小屈膝幅度交替向前摆腿并向下回扫，短促接地；脚步前进并有短暂双脚腾空，区别于高抬膝跑。',phase=>{
 const p=norm(phase),clock=p*2,index=Math.floor(clock),q=clock-index,dt=.26,air=.35*dt,feet:[Vec3,Vec3]=[v(0,0,0),v(0,0,0)];
 for(const side of [0,1] as const){const last=index-(index%2===side?0:1),elapsed=clock-last,from=v(side===0?-.13:.13,.07,.26*last+.14),to=v(from.x,.07,from.z+.52);if(elapsed<=.65)feet[side]=from;else {const u=(elapsed-.65)/1.35;feet[side]=blend(from,to,smooth(u));feet[side].y+=.030*Math.sin(Math.PI*u)**2;}}
 const y=q<.65?hermite(.916,.916,-9.81*air/2,9.81*air/2,q/.65,.65*dt):.916+9.81*air*((q-.65)*dt)/2-9.81*((q-.65)*dt)**2/2;
 const f=frame(v(0,y,.52*p),feet,.025,.2,1.05);f.arms=[.25-.44*Math.cos(2*Math.PI*p),.25+.44*Math.cos(2*Math.PI*p)];return show(f,v(0,0,.52*p),.26);
},[{phase:0,label:'左脚短促支撑'},{phase:.25,label:'右腿低屈膝前摆'},{phase:.43,label:'短暂腾空换脚'},{phase:.50,label:'右脚接地回扫'},{phase:.75,label:'左腿前摆'}],520);
export const techniqueSpeed340Studies=[aMarchStudy,aSkipStudy,bSkipStudy,straightLegRunStudy] as const;
