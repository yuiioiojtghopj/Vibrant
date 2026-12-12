import {add,mul,sub,unit,v} from './rig.js';
import type {Vec3} from './rig.js';
import {body,SIDES,X,Z} from './expansion-common.js';
import {accessoryPose,raiseArm} from './accessory-upper.js';
import {foot} from './bodyweight-common.js';
import {pad,rod,roller} from './machine-common.js';
import {base,bike,equipment,legPad,rockerJoint,ski,wheel,wheelStand} from './ergometers500.js';
import {grasp,repetition} from './strength500-tools.js';
import {stance500} from './power-ball500.js';
import {frac,norm,smooth} from './plyometric-common.js';
const tau=2*Math.PI;
function elliptical(t:number){
 const a=tau*t,hips=v(0,1.038+.022*Math.cos(2*a),-.025),p=accessoryPose(body(hips,unit(v(0,1,.08)),[v(-.16,.30,0),v(.16,.30,0)]));
 base(p,-.81,.70);const ap=equipment(p),pivot=v(0,.36,-.56);
 wheel(p,pivot,.207,-a);ap.rollers.push(roller('crank-axle',pivot,.382,.022,X));wheelStand(p,pivot,-.56);
 for(const[side,s]of SIDES){
  const phase=a+(s<0?0:Math.PI),c=Math.cos(phase),d=Math.sin(phase);
  const rear=add(pivot,v(s*.18,.174*c,.174*d));
  const front=v(s*.18,.21,rear.z+Math.sqrt(.966**2-(.21-rear.y)**2));
  const pedal=add(rear,mul(sub(front,rear),.54));
  const ankle=add(pedal,v(0,.184,-.060)),plate=legPad(p,side,ankle,0,.33);
  const fulcrum=v(s*.29,.84,.39),pin=v(fulcrum.x,front.y,front.z),joint=rockerJoint(fulcrum,pin,.38,.29);
  const handle=add(fulcrum,mul(unit(sub(fulcrum,joint)),.45));
  ap.rods.push(rod(side+'-crank',add(pivot,v(s*.18,0,0)),rear,.018),rod(side+'-tread-link',rear,front,.022),
   rod(side+'-pedal-riser',pedal,add(plate,v(0,-.02,0)),.018),rod(side+'-slider-rail',v(s*.18,.159,.12),v(s*.18,.159,.69),.017),
   rod(side+'-slide-axle',front,pin,.012),rod(side+'-drive-link',pin,joint,.015),rod(side+'-rocker',joint,handle,.021),
   rod(side+'-pivot-post',v(s*.40,.045,.53),v(s*.40,fulcrum.y,fulcrum.z),.025),rod(side+'-rocker-axle',fulcrum,v(s*.40,fulcrum.y,fulcrum.z),.014),rod(side+'-pivot-foot',v(s*.40,.045,.53),v(0,.045,.53),.025),rod(side+'-handgrip',add(handle,v(-.07,0,0)),add(handle,v(.07,0,0)),.016));
  ap.rollers.push(roller(side+'-slider',front,.065,.034,X));
  grasp(p,side,handle,X,v(s*.65,-.85,-.28));
 }return p;
}
function treadmill(t:number){
 const tilt=.115,f=v(0,Math.sin(tilt),Math.cos(tilt)),n=v(0,Math.cos(tilt),-Math.sin(tilt)),top=v(0,.20,0);
 const deck=(x:number,y:number,z:number)=>add(top,add(v(x,0,0),add(mul(n,y),mul(f,z))));
 const feet=SIDES.map(([,s])=>{const u=norm(t+(s<0?0:.5)),swing=frac(u,.61,1);
  const z=u<.61?.2135-.427*u/.61:-.2135+.427*smooth(swing);
  return deck(s*.122,.07+.097*Math.sin(Math.PI*swing)**2,z);
 }) as [Vec3,Vec3];
 const p=accessoryPose(body(v(0,1.048+.024*Math.cos(4*Math.PI*t),-.02),unit(v(0,1,.08)),feet));
 base(p,-.89,.86);const ap=equipment(p);ap.pads.push(pad('inclined-belt',top,f,1.53,.64,n,X,.071));
 for(let i=0;i<15;i++){const z=.75-(i+norm(7*t))*.10;ap.rods.push(rod('belt-slat-'+i,deck(-.287,.002,z),deck(.287,.002,z),.002));}
 for(const[side,s]of SIDES){const i=side==='left'?0:1;foot(p,side,feet[i],f,n);
  const swing=s*.46*Math.cos(tau*t);raiseArm(p,side,unit(v(s*.12,-1,Math.sin(swing))),unit(v(s*.055,-.23,1)));
  ap.rods.push(rod(side+'-deck-frame',deck(s*.345,-.05,-.79),deck(s*.345,-.05,.79),.033),rod(side+'-front-leg',deck(s*.345,-.06,.70),v(s*.345,.033,.67),.024),
   rod(side+'-rear-leg',deck(s*.345,-.06,-.70),v(s*.345,.033,-.70),.024),rod(side+'-console-post',deck(s*.35,-.04,.58),v(s*.35,1.38,.59),.028),
   rod(side+'-rail',v(s*.35,1.26,.07),v(s*.35,1.37,.59),.023));}
 const bracket=v(0,1.366,.629);
 ap.rods.push(rod('console-crossbeam',add(bracket,v(-.35,0,0)),add(bracket,v(.35,0,0)),.017));
 for(const[side,sign]of SIDES)ap.rods.push(rod(side+'-console-bracket',v(sign*.35,1.38,.59),add(bracket,v(sign*.35,0,0)),.017));
 ap.pads.push(pad('display',v(0,1.40,.595),unit(v(0,.7,.7)),.19,.55,unit(v(0,.7,-.7)),X,.032));
 return p;
}
function armCycle(t:number){
 const p=stance500(.535,-.26,-.045,[v(-.18,.07,.22),v(.18,.07,.22)]);
 base(p,-.56,.69);const ap=equipment(p),pivot=v(0,1.003,.116),seat=v(0,.417,-.225);
 ap.pads.push(pad('seat',seat,Z,.36,.36));ap.rods.push(rod('seat-post',v(0,.045,-.225),add(seat,v(0,-.065,0)),.034));wheel(p,pivot,.15,tau*t);wheelStand(p,pivot,.49);ap.rollers.push(roller('hand-crank-axle',pivot,.35,.020,X));
 for(const[side,s]of SIDES){const phase=tau*t+(s<0?0:Math.PI),at=add(pivot,v(s*.165,.139*Math.sin(phase),.139*Math.cos(phase)));
  const handle=add(at,v(s*.067,0,0));grasp(p,side,handle,X,v(s*.68,-.75,-.35));
  ap.rods.push(rod(side+'-crank',add(pivot,v(s*.165,0,0)),at,.016),rod(side+'-rotating-grip',at,add(at,v(s*.126,0,0)),.014));
 }return p;
}
export const ergMiddle500=[
 repetition('conditioning','elliptical-cross-trainer','Elliptical Cross Trainer','椭圆交叉训练机','脚掌持续踩住两个踏板，一脚向前上方时另一脚向后，两手跟随活动杆。','Keep both feet on their platforms and stride along the opposed elliptical paths with the linked handles.',1.75,elliptical,['左踏板在高位','Left platform high'],['对侧踏板升高','Opposite platform rises']),
 repetition('conditioning','recumbent-cycling','Recumbent Cycling','靠背卧式单车','后背靠住座椅，双手握侧柄，两脚向身体前方交替踩圆。','Rest the back against the seat and pedal forward on opposite cranks while holding the side handles.',1.55,t=>bike(t,true),['靠背就坐','Settle into the seat'],['对侧脚踩出','Extend the opposite leg']),
 repetition('conditioning','treadmill-incline-walk','Incline Treadmill Walk','跑步机上坡步行','沿固定斜度的跑带前行。支撑脚随带后移，摆动脚向坡上方落下。','Walk up the incline as the belt carries the stance foot downhill. Let the opposite arm swing through.',1.42,treadmill,['左脚落在坡上','Plant the left foot uphill'],['另一脚前迈','Step uphill with the other foot']),
 repetition('conditioning','upright-arm-ergometer','Upright Arm Ergometer','上肢功率车手摇训练','坐稳并让双脚落地，双手握住相位相反的曲柄，交替推、拉转过整圈。','Sit with the feet grounded and drive the opposed hand cranks continuously through a full circle.',1.65,armCycle,['双脚支撑','Plant both feet'],['曲柄换位','Exchange crank positions'])
];
export const alternateSki500=repetition('conditioning','alternating-arm-ski-ergometer','Alternating-arm Ski Ergometer','滑雪机交替拉杖','左右绳柄交替下拉，胸廓随拉动侧轻转，对侧手举起收绳。','Alternate the pulls with a small rotation of the ribcage as the opposite handle recoils.',1.8,t=>ski(t,true),['左手拉至身侧','Finish the left pull'],['右手完成下拉','Finish the right pull']);
