import {add,cross,length,mul,sub,unit,v} from './rig.js';
import type {StudyPose,Vec3} from './rig.js';
import {body,SIDES,X,Y,Z} from './expansion-common.js';
import {accessoryPose} from './accessory-upper.js';
import {legTo} from './bodyweight-common.js';
import type {Pad,Rod,Roller} from './machine-common.js';
import {pad,rod,roller} from './machine-common.js';
import {grasp,mid,repetition} from './strength500-tools.js';
import {cleanChannel} from './clean.js';
import {frac,norm,smooth} from './plyometric-common.js';
import {stance500} from './power-ball500.js';

const tau=2*Math.PI;
const cam={yaw:63,pitch:12,viewBox:'-105 -32 510 428'};
type Frame={rods:Rod[];pads:Pad[];rollers:Roller[];cables?:{id:string;a:Vec3;b:Vec3}[]};
function equipment(p:StudyPose){return p.apparatus as Frame;}
function base(p:StudyPose,z1:number,z2:number){
 p.camera=cam;p.apparatus={rods:[rod('chassis',v(0,.045,z1),v(0,.045,z2),.035),
 ...[z1,z2].map((z,i)=>rod('stabilizer-'+i,v(-.335,.03,z),v(.335,.03,z),.03))],pads:[],rollers:[]};
}
function wheel(p:StudyPose,c:Vec3,r:number,a:number,hubWidth=.12){
 const ap=equipment(p),edge=(k:number)=>add(c,v(0,r*Math.sin(tau*k/24+a),r*Math.cos(tau*k/24+a)));
 ap.rollers!.push(roller('flywheel-hub',c,hubWidth,.047,X));
 for(let i=0;i<24;i++){
  ap.rods!.push(rod('flywheel-rim-'+i,edge(i),edge(i+1),.012));
  if(i%3===0)ap.rods!.push(rod('fan-blade-'+i,c,edge(i),.016));
 }
}
// Paired bearings carry the axle. The support legs stay outside the swept disc.
function wheelStand(p:StudyPose,center:Vec3,baseZ:number){
 const ap=equipment(p),spread=.09;
 ap.rollers.push(roller('flywheel-axle',center,2*(spread+.014),.021,X));
 ap.rods.push(rod('wheel-base-crossmember',v(Math.min(0,center.x-spread),.045,baseZ),v(center.x+spread,.045,baseZ),.025));
 for(const[side,sign]of SIDES){
  const bearing=add(center,v(sign*spread,0,0));
  ap.rods.push(rod(side+'-bearing-post',v(bearing.x,.045,baseZ),bearing,.022));
  ap.rollers.push(roller(side+'-bearing',bearing,.028,.034,X));
 }
}
function legPad(p:StudyPose,side:'left'|'right',ankle:Vec3,pitch:number,length=.29,kneePole=Z){
 const f=v(0,Math.sin(pitch),Math.cos(pitch)),n=v(0,Math.cos(pitch),-Math.sin(pitch));
 legTo(p,side,ankle,kneePole,f,n);
 const contact=add(ankle,add(mul(f,.06),mul(n,-.07)));
 equipment(p).pads.push(pad(side+'-footrest',contact,f,length,.14,n,X,.026));return contact;
}
const drive=cleanChannel([[0,0],[.025,0],[.30,1],[.53,1],[.98,0],[1,0]]);
const swing=cleanChannel([[0,0],[.11,0],[.36,1],[.46,1],[.68,0],[1,0]]);
const pull=cleanChannel([[0,0],[.22,0],[.42,1],[.46,1],[.61,0],[1,0]]);
// Hip heights fitted to the garment contact on the finite, fixed seat.
const rowSeatHeight=cleanChannel([
 [0.0,0.48723],[0.02,0.48723],[0.04,0.48645],[0.06,0.48343],[0.08,0.47968],[0.1,0.47686],
 [0.12,0.47607],[0.14,0.47804],[0.16,0.48245],[0.18,0.48849],[0.2,0.49445],[0.22,0.50107],
 [0.24,0.50746],[0.26,0.51321],[0.28,0.52314],[0.3,0.52752],[0.32,0.52973],[0.34,0.53069],
 [0.36,0.53094],[0.38,0.53094],[0.4,0.53094],[0.42,0.53094],[0.44,0.53094],[0.46,0.53094],
 [0.48,0.53062],[0.5,0.52925],[0.52,0.52655],[0.54,0.52054],[0.56,0.51799],[0.58,0.51572],
 [0.6,0.5127],[0.62,0.5092],[0.64,0.50524],[0.66,0.50114],[0.68,0.49699],[0.7,0.49294],
 [0.72,0.48927],[0.74,0.48525],[0.76,0.48164],[0.78,0.47891],[0.8,0.47701],[0.82,0.4761],
 [0.84,0.47613],[0.86,0.47703],[0.88,0.47867],[0.9,0.48079],[0.92,0.48313],[0.94,0.48519],
 [0.96,0.4867],[0.98,0.48723],[1.0,0.48723],
]);
const airSeatHeight=cleanChannel([
 [0.0,0.90731],[0.02,0.9099],[0.04,0.91224],[0.06,0.91425],[0.08,0.91585],[0.1,0.917],
 [0.12,0.91765],[0.14,0.91777],[0.16,0.91737],[0.18,0.91646],[0.2,0.91501],[0.22,0.91318],
 [0.24,0.91095],[0.26,0.90837],[0.28,0.9055],[0.3,0.9024],[0.32,0.89909],[0.34,0.8958],
 [0.36,0.89232],[0.38,0.89034],[0.4,0.89335],[0.42,0.89614],[0.44,0.89889],[0.46,0.9017],
 [0.48,0.90451],[0.5,0.90731],[0.52,0.9099],[0.54,0.91224],[0.56,0.91425],[0.58,0.91585],
 [0.6,0.917],[0.62,0.91765],[0.64,0.91777],[0.66,0.91737],[0.68,0.91646],[0.7,0.91501],
 [0.72,0.91318],[0.74,0.91095],[0.76,0.90837],[0.78,0.9055],[0.8,0.9024],[0.82,0.89909],
 [0.84,0.8958],[0.86,0.89232],[0.88,0.89034],[0.9,0.89335],[0.92,0.89614],[0.94,0.89889],
 [0.96,0.9017],[0.98,0.90451],[1.0,0.90731],
]);
const recumbentSeatHeight=cleanChannel([
 [0,0.613231],[0.02,0.612951],[0.04,0.612573],[0.06,0.612067],[0.08,0.611352],
 [0.1,0.610205],[0.12,0.607988],[0.14,0.602482],[0.148,0.59756],[0.154,0.592584],
 [0.16,0.59103],[0.18,0.582815],[0.187,0.578466],[0.191,0.576149],[0.194,0.577725],
 [0.2,0.580738],[0.22,0.588666],[0.235,0.592507],[0.24,0.595825],[0.247,0.600478],
 [0.26,0.605443],[0.28,0.609011],[0.3,0.610691],[0.32,0.611644],[0.34,0.612273],
 [0.36,0.612732],[0.38,0.613074],[0.4,0.61332],[0.42,0.613476],[0.44,0.613544],
 [0.46,0.613525],[0.48,0.613421],[0.5,0.613231],[0.52,0.612951],[0.54,0.612573],
 [0.56,0.612067],[0.58,0.611352],[0.6,0.610205],[0.62,0.607988],[0.64,0.602482],
 [0.648,0.59756],[0.654,0.592584],[0.66,0.59103],[0.68,0.582815],[0.687,0.578466],
 [0.691,0.576149],[0.694,0.577725],[0.7,0.580738],[0.72,0.588666],[0.735,0.592507],
 [0.74,0.595825],[0.747,0.600478],[0.76,0.605443],[0.78,0.609011],[0.8,0.610691],
 [0.82,0.611644],[0.84,0.612273],[0.86,0.612732],[0.88,0.613074],[0.9,0.61332],
 [0.92,0.613476],[0.94,0.613544],[0.96,0.613525],[0.98,0.613421],[1,0.613231]
]);
function rower(t:number){
 const a=drive(t),h=swing(t),draw=pull(t),lean=.34-.59*h,hips=v(0,rowSeatHeight(norm(t)),-.43*a);
 const feet:[Vec3,Vec3]=[v(-.14,.245,.29),v(.14,.245,.29)];
 const p=accessoryPose(body(hips,v(0,Math.cos(lean),Math.sin(lean)),feet));base(p,-.78,.95);
 const ap=equipment(p),railA=v(0,.28,-.73),railB=v(0,.28,.25),seat=v(0,.425,hips.z+.005);
 ap.rods!.push(rod('slide-rail',railA,railB,.036),rod('rail-support',railA,v(0,.045,-.73),.031),rod('front-support',railB,v(0,.045,.25),.031));
 ap.pads!.push(pad('sliding-seat',seat,Z,.25,.31,Y,X,.042));ap.rollers!.push(roller('seat-carriage',add(seat,v(0,-.067,0)),.14,.042));
 const rotor=v(.30,.58,.83),drum=v(0,rotor.y,rotor.z);
 wheel(p,rotor,.235,tau*t*2);wheelStand(p,rotor,.83);
 ap.rollers.push(roller('chain-drum',drum,.095,.070,X),roller('transmission-axle',v(.15,drum.y,drum.z),.30,.018,X));
 const sh=mid(p,'Shoulder'),center=add(sh,v(0,-.12-.10*draw,.605-.455*draw));
 ap.rods!.push(rod('rowing-handle',add(center,v(-.215,0,0)),add(center,v(.215,0,0)),.015));
 const delta=sub(center,drum),distance=length(delta),dir=unit(delta),ratio=.07/distance;
 const radial=add(mul(dir,ratio),mul(v(0,-dir.z,dir.y),Math.sqrt(1-ratio**2)));
 ap.cables=[{id:'chain',a:center,b:add(drum,mul(radial,.070))}];
 for(const[side,s]of SIDES){
  const plate=legPad(p,side,feet[s<0?0:1],.67);
  ap.rods!.push(rod(side+'-foot-post',add(plate,v(0,-.025,0)),v(s*.14,.055,.36),.023),rod(side+'-foot-crossmember',v(s*.14,.055,.36),v(0,.055,.36),.021));
  grasp(p,side,add(center,v(s*.175,0,0)),X,v(s*.64,-.73,-.88));
 }return p;
}
// Overhead guide feeds a spring reel. Each straight segment meets the next
// along the tangent, including the short segments wrapped around the guide.
function skiCord(ap:Frame,side:'left'|'right',sign:number,handleEnd:Vec3){
 const center=v(sign*.255,2.06,.56),post=v(sign*.34,2.06,.77);
 const cordRadius=.55/132,guideRadius=.032,pitch=guideRadius+cordRadius;
 const delta=sub(handleEnd,center),d=length(delta);
 const angle=(Math.atan2(delta.y,delta.z)-Math.acos(pitch/d)+tau)%tau;
 const at=(theta:number,r=pitch)=>add(center,v(0,r*Math.sin(theta),r*Math.cos(theta)));
 const outlet=at(angle),feed=at(0);
 const cords=ap.cables??=[];
 cords.push({id:side+'-cord',a:outlet,b:handleEnd});
 const count=12,step=angle/count;
 let previous=feed;
 for(let i=0;i<count;i++){
  const corner=at(step*(i+.5),pitch/Math.cos(step/2));
  cords.push({id:side+'-wrap-'+i,a:previous,b:corner});previous=corner;
 }
 cords.push({id:side+'-wrap-end',a:previous,b:outlet});
 const reelRadius=.070,reelPitch=reelRadius+cordRadius;
 const reel=v(center.x,.32,feed.z+reelPitch),reelContact=v(center.x,reel.y,feed.z);
 cords.push({id:side+'-return',a:reelContact,b:feed});ap.cables=cords;
 ap.rollers.push(roller(side+'-outlet',center,.048,guideRadius,X),roller(side+'-outlet-axle',center,.115,.010,X),
  roller(side+'-takeup-reel',reel,.068,reelRadius,X),roller(side+'-reel-axle',reel,.130,.014,X));
 ap.rods.push(rod(side+'-outlet-arm',post,add(center,v(sign*.051,0,0)),.016),
  rod(side+'-reel-mount',v(post.x,reel.y,post.z),add(reel,v(sign*.059,0,0)),.016));
 const unwound=length(sub(handleEnd,outlet))+2*count*pitch*Math.tan(step/2);
 const theta=-unwound/reelPitch,face=add(reel,v(sign*.034,0,0));
 const radial=v(0,Math.sin(theta),Math.cos(theta));
 ap.rods.push(rod(side+'-reel-marker',add(face,mul(radial,.021)),add(face,mul(radial,.058)),.003));
}
function ski(t:number,alternate:boolean){
 const angle=tau*t,a=(1-Math.cos(angle))/2,bodyAction=alternate?.18+.23*Math.sin(angle)**2:a;
 const p=stance500(.90-.115*bodyAction,-.09-.11*bodyAction,.12+.83*bodyAction,[v(-.19,.07,0),v(.19,.07,0)]);
 base(p,-.26,.94);const ap=equipment(p);
 if(alternate){
  const twist=.17*Math.cos(angle),sh=mid(p,'Shoulder');
  for(const[side,s]of SIDES)p.joints[`${side}Shoulder`]=add(sh,v(s*.2*Math.cos(twist),0,s*.2*Math.sin(twist)));
 }
 for(const[side,s]of SIDES){
  const f=alternate&&s<0?1-a:a;
  const sh=p.joints[`${side}Shoulder`],center=v(s*.255,sh.y+.37-.91*f,sh.z+.365-.55*f);
  grasp(p,side,center,Z,v(s*.58,.09,-.84));
  const reach=sub(p.joints[`${side}Wrist`],p.joints[`${side}Elbow`]),shaft=unit(v(0,reach.z,-reach.y));
  const end=add(center,mul(shaft,.082));
  Object.assign(p.handholds![side]!,{axis:shaft,grip:'neutral',palmNormal:v(-s,0,0),thumb:shaft});
  skiCord(ap,side,s,end);
  ap.rods!.push(rod(side+'-ski-handle',sub(center,mul(shaft,.065)),end,.015),
   rod(side+'-post',v(s*.34,.045,.77),v(s*.34,2.06,.77),.027),
   rod(side+'-base-link',v(s*.34,.045,.77),v(0,.045,.77),.023));

 }ap.rods!.push(rod('overhead-brace',v(-.34,2.06,.77),v(.34,2.06,.77),.027));p.camera={...cam,viewBox:'-105 -77 520 468'};return p;
}
// Intersection of two fixed-length planar links. The selected assembly branch
// stays on the lower side of the handle axle for the complete crank revolution.
export function rockerJoint(fulcrum:Vec3,driver:Vec3,r:number,link:number){
 const delta=v(0,driver.y-fulcrum.y,driver.z-fulcrum.z),d=length(delta),dir=unit(delta);
 const axial=(r*r-link*link+d*d)/(2*d),normal=Math.sqrt(Math.max(0,r*r-axial*axial));
 return add(fulcrum,add(mul(dir,axial),mul(v(0,dir.z,-dir.y),normal)));
}
// The two external tangents share a pitch line with the crank and fan pulleys.
function bikeBelt(ap:Frame,pivot:Vec3,fan:Vec3){
 const drive=add(pivot,v(.049,0,0)),driven=add(fan,v(.049,0,0));
 const delta=sub(driven,drive),u=unit(delta),radial=v(0,u.z,-u.y),cosine=(.060-.030)/length(delta);
 for(const sign of [-1,1]){
  const n=add(mul(u,cosine),mul(radial,sign*Math.sqrt(1-cosine*cosine)));
  ap.rods.push(rod('drive-belt-'+sign,add(drive,mul(n,.060)),add(driven,mul(n,.030)),.004));
 }
 ap.rollers.push(roller('crank-pulley',drive,.011,.056,X),roller('fan-pulley',driven,.011,.026,X));
}
function bike(t:number,recumbent:boolean){
 const a=tau*t,lean=recumbent?-.39:.19,seatFrame=v(0,recumbent?.610:.875,recumbent?-.36:-.12);
 const y=(recumbent?recumbentSeatHeight:airSeatHeight)(norm(t));
 const drift=recumbent?-(y-seatFrame.y)*Math.tan(.39)-.00035/Math.cos(.39):0;
 const hips=v(0,y,seatFrame.z+drift);
 const p=accessoryPose(body(hips,v(0,Math.cos(lean),Math.sin(lean)),[add(hips,v(-.14,-.52,.18)),add(hips,v(.14,-.52,.18))]));
 base(p,-.67,.9);const ap=equipment(p),pivot=v(0,recumbent?.38:.38,recumbent?.22:.075),fan=v(0,.41,.65);
 const seat=v(0,recumbent?.510:.771,seatFrame.z+(recumbent?-.016:-.065));ap.pads!.push(pad('saddle',seat,Z,recumbent?.275:.16,recumbent?.36:.185));
 ap.rods!.push(rod('seat-post',v(0,.045,seatFrame.z-.04),add(seat,v(0,-.065,0)),.033),rod('crank-post',v(0,.045,pivot.z),pivot,.035));
 ap.rollers!.push(roller('crank-hub',pivot,.074,.058),roller('pedal-axle',pivot,.169,.016,X));wheel(p,fan,recumbent?.185:.305,-2*a,.074);wheelStand(p,fan,.74);bikeBelt(ap,pivot,fan);
 if(recumbent){const up=v(0,Math.cos(lean),Math.sin(lean)),n=unit(cross(X,up)),back=add(add(seatFrame,mul(up,.29)),mul(n,-.12535));
  ap.pads!.push(pad('backrest',back,up,.62,.34,n));ap.rods!.push(rod('back-post',v(0,.045,-.62),add(back,mul(n,-.062)),.028));}
 for(const[side,s]of SIDES){
  const theta=a+(s<0?0:Math.PI),shaft=add(pivot,v(s*.16,.145*Math.cos(theta),.145*Math.sin(theta)));
  const ankle=add(shaft,v(0,.080,-.060));legPad(p,side,ankle,0,.19,recumbent?v(0,1,.24):Z);
  const pin=add(pivot,v(s*.075,0,0));ap.rods!.push(rod(side+'-crank',pin,v(pin.x,shaft.y,shaft.z),.016),rod(side+'-pedal-spindle',v(pin.x,shaft.y,shaft.z),add(shaft,v(s*.046,0,0)),.009));
  const fulcrum=v(s*.29,.66,.35),driver=v(fulcrum.x,shaft.y,shaft.z),end=rockerJoint(fulcrum,driver,.29,.43);
  const handle=recumbent?add(seatFrame,v(s*.275,.185,.145)):add(fulcrum,mul(unit(sub(fulcrum,end)),.47));
  grasp(p,side,handle,recumbent?Z:X,v(s*.65,-.87,-.3));
  if(recumbent){
   const axis=unit(v(0,1,.045)),tip=add(handle,mul(axis,.081));
   Object.assign(p.handholds![side]!,{axis,palmNormal:v(-s,0,0),thumb:axis,grip:'neutral'});
   ap.rods.push(rod(side+'-frame-handle',sub(handle,mul(axis,.067)),tip,.016),
    rod(side+'-handle-mount',tip,add(tip,v(s*.015,0,.115)),.017),
    rod(side+'-handle-upright',add(tip,v(s*.015,0,.115)),v(s*.290,.045,-.39),.017),
    rod(side+'-handle-foot',v(s*.290,.045,-.39),v(0,.045,-.39),.019));
  }
  else {ap.rods!.push(rod(side+'-rocker',end,handle,.021),rod(side+'-grip',add(handle,v(-.071,0,0)),add(handle,v(.071,0,0)),.016),rod(side+'-link',end,driver,.012),rod(side+'-link-pin',driver,shaft,.011),rod(side+'-pivot-mount',fulcrum,add(fan,v(s*.09,0,0)),.023));}
 }return p;
}
function stairs(t:number){
 const q=norm(t),rise=.175,run=.265,ankles=SIDES.map(([side,s])=>{
  const u=norm(q+(side==='left'?0:.5)),swing=frac(u,.56,1),w=smooth(frac(swing,.28,.84));
  return v(s*.16,.57-2*rise*u+(2*rise+.085)*smooth(frac(swing,0,.55))-.085*smooth(frac(swing,.84,1)),.08-2*run*u+2*run*w);
 }) as [Vec3,Vec3];
 const p=stance500(1.105+.035*Math.cos(4*Math.PI*q),-.09,.12,ankles);base(p,-.8,.68);
 const ap=equipment(p);
 // The visible upper run ends at two stationary housings. Clip each moving
 // surface at the mouths, so a tread enters and leaves the casing continuously.
 const lower=-.35,upper=.625;
 for(let k=-2;k<=4;k++){
  const level=k-2*q,centerZ=.14+run*level;
  const back=Math.max(lower,centerZ-run/2),front=Math.min(upper,centerZ+run/2);
  if(front>back+1e-8)ap.pads.push(pad('tread-'+k,v(0,.50+rise*level,(front+back)/2),Z,front-back,.58,Y,X,.048));
 }
 ap.pads.push(pad('lower-return-cover',v(0,.267,lower-.10),Z,.20,.635,Y,X,.261),
  pad('upper-return-cover',v(0,.948,upper+.08),Z,.16,.635,Y,X,.940));
 ap.rods.push(rod('rail-crossmember',v(-.32,.05,.49),v(.32,.05,.49),.024));
 for(const[side,s]of SIDES){const handle=v(s*.345,1.32,.28);grasp(p,side,handle,X,v(s*.5,-.9,-.25));
  ap.rods!.push(rod(side+'-cross-grip',add(handle,v(-s*.043,0,0)),v(s*.445,handle.y,handle.z),.016),rod(side+'-handrail',v(s*.445,handle.y,handle.z-.19),v(s*.445,handle.y,handle.z+.21),.021),rod(side+'-handrail-post',v(s*.32,.05,.49),v(s*.445,handle.y,handle.z+.21),.024),
   rod(side+'-stringer',v(s*.31,.058,-.55),v(s*.31,.83,.64),.045));}
 return p;
}
export const ergStart500=[
 repetition('conditioning','rowing-ergometer','Rowing Ergometer','划船机','在滑座上先蹬腿，随后展髋把柄拉到下肋。回桨时先伸手，再前倾、屈膝。','Drive with the legs, open the hips and draw to the lower ribs. Send the hands away before sliding forward.',3.3,rower,['前端抓水位','Catch'],['拉至下肋','Finish the stroke']),
 repetition('conditioning','double-pole-ski-ergometer','Double-pole Ski Ergometer','滑雪机双杖下拉','双手从额前向后下方同步牵绳，屈髋压低身体，随后举手收绳。','Pull both cords down together with a hip hinge, then recover both handles overhead.',2.0,t=>ski(t,false),['双手高举','Set both handles high'],['屈髋完成下拉','Finish the double pull']),
 repetition('conditioning','air-bike','Air Bike','风阻单车','双脚交替踩踏，同时前推后拉左右活动手柄，前方风扇随曲柄转动。','Pedal opposite cranks and push and pull the linked handles as the fan turns.',1.28,t=>bike(t,false),['左脚在上','Left pedal high'],['右脚接力','Drive with the right foot']),
 repetition('conditioning','stair-climber','Stair Climber','登阶机','在向下运行的台阶上交替登阶。支撑脚随踏面下降，另一脚抬起踩上一级。','Alternate feet on the descending staircase. Lift the free foot and plant it on the higher tread.',1.45,stairs,['左脚踏高阶','Left foot on upper tread'],['右脚准备接替','Transfer support'])
];
export {bike,ski,base,legPad,wheel,wheelStand,equipment};
