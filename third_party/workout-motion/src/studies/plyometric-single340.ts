import { recoveryStep } from './plyometric-advanced.js';
import { add, blend, v } from './rig.js';
import { study } from './expansion-common.js';
import { absorb, between, flatFeet, flightVelocity, frac, frame, hermitePoint, jumpPose, launch, norm, plant, smooth } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
import { contactFlight, openJumpArms } from './plyometric320-common.js';

const singleFeet=flatFeet(v(.17,0,0));
function freeLeg(f:JumpFrame):JumpFrame {f.ankles[1]=add(f.hip,v(.15,-.49,-.20));f.pitches[1]=.22;return f;}
function show(f:JumpFrame){return openJumpArms(jumpPose(f,v(0,0,0),{yaw:-55,pitch:12,viewBox:'30 -35 395 400'}));}
export const singleVerticalHopStickStudy=study('single-leg-vertical-hop-and-stick','Single-leg Vertical Hop and Stick','单腿原地纵跳定住','同一只脚屈髋屈膝蓄力后向上跳起，落回原位置并单脚停稳；另一脚始终悬空，区别于低幅连续踝跳。',phase=>{
 const t=norm(phase)*2.40,start=frame(v(-.012,.925,0),singleFeet,.04,.22,.6),low=frame(v(-.012,.72,-.12),singleFeet,.26,-.35,.6),take=plant(frame(v(-.012,.98,.015),singleFeet,.055,1.3,.5),singleFeet,[-.48,0]),land=plant(frame(v(-.012,.90,.015),singleFeet,.15,.50,.65),singleFeet,[-.12,0]),bottom=frame(v(-.012,.72,-.10),singleFeet,.26,.15,.7),velocity=flightVelocity(take,land,.48);let f:JumpFrame;
 if(t<.34)f=between(start,low,t/.34);else if(t<.57)f=launch(low,take,frac(t,.34,.57),.23,velocity,singleFeet);else if(t<1.05)f=contactFlight(take,land,frac(t,.57,1.05),.48,.08);else if(t<1.27)f=absorb(land,bottom,frac(t,1.05,1.27),.22,add(velocity,v(0,-9.81*.48,0)),singleFeet);else f=between(bottom,start,frac(t,1.27,1.90));return show(freeLeg(f));
},[{phase:0,label:'单脚准备'},{phase:.34/2.4,label:'屈髋屈膝蓄力'},{phase:.57/2.4,label:'同脚向上蹬出'},{phase:.81/2.4,label:'垂直腾空'},{phase:1.05/2.4,label:'原位同脚落地'},{phase:1.90/2.4,label:'单脚定住'}],2400);

export const singleLegBoxJumpStudy=study('single-leg-box-jump','Single-leg Box Jump (Single-leg Landing)','单腿跳箱','单脚蹬地向前上方跳上矮箱，同一只脚在箱顶落地并停稳；随后逐脚走下复位，起跳和落箱都不借另一脚。',phase=>{
 const t=norm(phase)*6.70,high=flatFeet(v(.17,.25,.62)),start=freeLeg(frame(v(-.012,.925,0),singleFeet,.04,.22,.6)),low=frame(v(-.012,.72,-.10),singleFeet,.28,-.35,.6),take=plant(frame(v(-.012,.98,.03),singleFeet,.06,1.35,.5),singleFeet,[-.48,0]),land=plant(frame(v(-.012,1.15,.60),high,.16,.55,.6),high,[-.12,0]),bottom=frame(v(-.012,.94,.55),high,.28,.2,.65),top=freeLeg(frame(v(-.012,1.175,.62),high,.04,.22,.6)),oneDown=frame(v(.20,.80,.36),[high[0],v(.43,.07,.05)],.12,.22,.6),bothDown=frame(v(.20,.86,.025),[singleFeet[0],v(.43,.07,.05)],.06,.22,.6),velocity=flightVelocity(take,land,.58);let f:JumpFrame;
 if(t<.35)f=freeLeg(between(start,low,t/.35));else if(t<.60)f=freeLeg(launch(low,take,frac(t,.35,.60),.25,velocity,singleFeet));else if(t<1.18)f=freeLeg(contactFlight(take,land,frac(t,.60,1.18),.58,.13));else if(t<1.40)f=freeLeg(absorb(land,bottom,frac(t,1.18,1.40),.22,add(velocity,v(0,-9.81*.58,0)),high));else if(t<1.95)f=freeLeg(between(bottom,top,frac(t,1.40,1.95)));else if(t<2.35)f=top;else if(t<3.65)f=recoveryStep(top,oneDown,frac(t,2.35,3.65),1,'offBox');else if(t<4.95)f=recoveryStep(oneDown,bothDown,frac(t,3.65,4.95),0,'down');else if(t<6.20)f=recoveryStep(bothDown,start,frac(t,4.95,6.20),1,'collect');else f=start;
 const p=show(f);p.camera={yaw:-65,pitch:13,viewBox:'25 -65 470 425'};p.boxes=[{id:'single-box',center:v(0,0,.65),width:.55,depth:.55,height:.25}];return p;
},[{phase:0,label:'单脚站在箱前'},{phase:.35/6.7,label:'单脚蓄力'},{phase:.60/6.7,label:'同脚蹬离地面'},{phase:.90/6.7,label:'向箱顶腾空'},{phase:1.40/6.7,label:'同脚箱顶缓冲'},{phase:2.20/6.7,label:'箱顶单脚停稳'},{phase:4.95/6.7,label:'逐脚走下复位'}],6700);

export const singleDropLandingStudy=study('single-leg-drop-landing','Single-leg Drop Landing','单腿下台落地定住','从矮台迈下，左脚先接地并屈髋屈膝吸收，另一脚保持悬空，单脚站稳；随后落下另一脚，再分步回台。',phase=>{
 const t=norm(phase)*6.6,high=flatFeet(v(0,.20,-.40)),floor=flatFeet(v(.17,0,.26)),start=frame(v(0,1.125,-.40),high),lead=frame(v(.16,1.06,-.27),[v(0,.32,.04),high[1]],.08,.22,.55),release=plant(frame(v(.095,1.06,-.10),lead.ankles,.08,.35,.6),high,[0,-.60]);release.ankles[0]=lead.ankles[0];
 const touch=plant(frame(v(-.012,1.06-9.81*.22*.22/2,.24),floor,.20,.55,.6),floor,[-.12,0]),low=frame(v(-.012,.67,.18),floor,.32,.2,.7),standing=freeLeg(frame(v(-.012,.925,.26),floor,.04,.22,.6)),both=frame(v(.10,.86,.26),[floor[0],v(.28,.07,.26)],.06,.22,.6),backLeft=frame(v(.07,.82,.10),[v(0,.07,-.04),both.ankles[1]],.10,.22,.6),backBoth=frame(v(.07,.88,-.04),[v(0,.07,-.04),v(.28,.07,-.04)],.06,.22,.6),upLeft=frame(v(.03,.88,-.22),[high[0],backBoth.ankles[1]],.15,.22,.6),velocity=flightVelocity(release,touch,.22);let f:JumpFrame;
 if(t<.30){f=between(start,start,0);f.hip.x=.16*smooth(t/.30);f.hip.y-=.046*smooth(t/.30);}
 else if(t<.85){const q=frac(t,.30,.85);f=between({...start,hip:v(.16,1.079,-.40)},lead,q);f.ankles[0].y+=.06*Math.sin(Math.PI*q)**2;f.ankles[1]=high[1];}
 else if(t<1.05){const q=frac(t,.85,1.05);f=between(lead,release,q);f=plant(f,[lead.ankles[0],high[1]],f.pitches);f.hip=hermitePoint(lead.hip,release.hip,v(0,0,0),velocity,q,.20);}
 else if(t<1.27)f=contactFlight(release,touch,frac(t,1.05,1.27),.22,.03);
 else if(t<1.49)f=absorb(touch,low,frac(t,1.27,1.49),.22,add(velocity,v(0,-9.81*.22,0)),floor);
 else if(t<2.05)f=between(low,standing,frac(t,1.49,2.05));
 else if(t<2.50)f=standing;
 else if(t<3.10)f=recoveryStep(standing,both,frac(t,2.50,3.10),1,'offBox');
 else if(t<3.65)f=recoveryStep(both,backLeft,frac(t,3.10,3.65),0);
 else if(t<4.20)f=recoveryStep(backLeft,backBoth,frac(t,3.65,4.20),1);
 else if(t<5.15)f=recoveryStep(backBoth,upLeft,frac(t,4.20,5.15),0,'up');
 else if(t<6.10)f=recoveryStep(upLeft,start,frac(t,5.15,6.10),1,'up');
 else f=start;
 if(t>=1.05&&t<2.50){const q=frac(t,1.05,1.27);f.ankles[1]=blend(release.ankles[1],add(f.hip,v(.15,-.49,-.20)),smooth(q));f.pitches[1]=-.60+(.22+.60)*smooth(q);}
 const p=show(f);p.camera={yaw:-60,pitch:12,viewBox:'20 5 405 360'};p.boxes=[{id:'single-drop-platform',center:v(0,0,-.48),width:.66,depth:.54,height:.20}];return p;
},[{phase:0,label:'矮台上准备'},{phase:.85/6.6,label:'迈离台沿'},{phase:1.16/6.6,label:'自然下落'},{phase:1.27/6.6,label:'单脚先接地'},{phase:1.49/6.6,label:'单脚缓冲'},{phase:2.25/6.6,label:'单脚定住'},{phase:5.15/6.6,label:'分步回台'}],6600);
export const singlePlyometric340Studies=[singleVerticalHopStickStudy,singleLegBoxJumpStudy,singleDropLandingStudy] as const;
