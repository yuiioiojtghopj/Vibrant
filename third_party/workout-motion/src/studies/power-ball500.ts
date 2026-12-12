import { add, blend, BODY, mul, unit, v } from './rig.js';
import type { Vec3,StudyPose } from './rig.js';
import { arm,body,SIDES,X,Y,Z } from './expansion-common.js';
import { foot,floorBody } from './bodyweight-common.js';
import { accessoryPose } from './accessory-upper.js';
import { pad } from './machine-common.js';
import { cleanChannel } from './clean.js';
import { frac,hermitePoint,norm,smooth } from './plyometric-common.js';
import { entry } from './catalog500-entry.js';
import type { Mark } from './catalog500-entry.js';
const radius=.12,gravity=9.81;
export function stance500(y:number,z:number,lean:number,feet:[Vec3,Vec3]=[v(-.21,.07,0),v(.21,.07,0)]){
 const p=accessoryPose(body(v(0,y,z),v(0,Math.cos(lean),Math.sin(lean)),feet));
 for(const [i,[side]]of SIDES.entries())foot(p,side,feet[i]);
 return p;
}
function kneel(lean:number){
 const hips=v(0,.49,-.08),p=floorBody(hips,v(0,Math.cos(lean),Math.sin(lean)));
 for(const [side,s]of SIDES){const knee=v(s*.10,hips.y-BODY.thigh,hips.z);
  p.joints[`${side}Knee`]=knee;foot(p,side,add(knee,v(0,.095,-Math.sqrt(BODY.shin**2-.095**2))),v(0,Math.sin(-2.12488),Math.cos(-2.12488)),v(0,Math.cos(-2.12488),-Math.sin(-2.12488)));}
 p.exactSurfaceContours=true;return p;
}
export function palmBall(p:StudyPose,ball:Vec3,hand=ball,r=radius,under=0){
 for(const[side,s]of SIDES){const normal=unit(v(s,-under,0)),center=add(hand,mul(normal,r+.014));
  arm(p.joints,side,add(add(center,v(0,0,-.05)),mul(normal,.024)),v(s,-.22,-.10));
  (p.handContacts??={})[side]={center,normal,forward:Z};}
 p.balls=[{id:'medicine-ball',center:ball,radius:r,rotation:0}];return p;
}
type Toss='wall-ball'|'scoop'|'kneeling-chest'|'kneeling-overhead';
function rebound(kind:Toss){
 const kneeling=kind.startsWith('kneeling'),vertical=kind==='scoop',wallBall=kind==='wall-ball',over=kind==='kneeling-overhead';
 const low=vertical?v(0,.69,.38):wallBall?v(0,.94,.34):over?v(0,1.40,.15):v(0,.87,.25);
 const release=vertical?v(0,1.27,.46):wallBall?v(0,1.80,.32):over?v(0,1.24,.34):v(0,.98,.51);
 const prep=wallBall?v(0,1.24,.30):vertical?v(0,1.05,.39):low;
 const air=wallBall?.80:vertical?.65:over?.38:.28,drive=wallBall?.44:.34,vy=gravity*air/2,speed=vertical?0:(wallBall?1.30:2.85);
 const releaseAt=.44+drive,catchAt=releaseAt+air,endAt=catchAt+drive,duration=endAt+.52;
 function pose(phase:number){
  const t=norm(phase)*duration;let ball:Vec3,hand:Vec3,extension=0,dip=0;
  if(t<.44){dip=smooth(t/.44);ball=blend(prep,low,dip);hand=ball;}
  else if(t<releaseAt){const q=(t-.44)/drive;extension=smooth(q);dip=1-extension;ball=hermitePoint(low,release,v(0,0,0),v(0,vy,speed),q,drive);hand=ball;}
  else if(t<catchAt){extension=1;const f=t-releaseAt;ball=add(release,v(0,vy*f-gravity*f*f/2,speed*Math.min(f,air-f)));
   const coast=.045,edge=Math.min(f,air-f,coast);hand=add(release,v(0,vy*(edge-edge*edge/(2*coast)),speed*(edge-edge*edge/(2*coast))));}
  else if(t<endAt){const q=(t-catchAt)/drive;dip=smooth(q);extension=1-dip;ball=hermitePoint(release,low,v(0,-vy,-speed),v(0,0,0),q,drive);hand=ball;}
  else {dip=1-smooth((t-endAt)/.52);ball=blend(prep,low,dip);hand=ball;}
  const p=kneeling?kneel((over?-.055:.055)+extension*.065):stance500(.90-dip*(wallBall?.32:.24),-dip*.16,.035+dip*(wallBall?.25:.55));
  palmBall(p,ball,hand,radius,vertical?.68:wallBall?.30:0);
  if(!vertical){const wallZ=release.z+speed*air/2+radius,h=wallBall?2.76:1.85;
   p.apparatus={pads:[{...pad('target-wall',v(0,h/2,wallZ),Y,h,1.2,v(0,0,-1),X,.055),backdrop:true}]};}
  p.camera={yaw:vertical?49:67,pitch:10,viewBox:wallBall?'-60 -145 475 500':kneeling?'0 44 370 315':'-55 -7 455 375'};return p;
 }
 const marks:Mark[]=[[0,'持球准备','Hold the ball ready'],[.44/duration,kneeling?'准备出球':'屈髋屈膝蓄力',kneeling?'Set the throwing position':'Load the hips and knees'],[releaseAt/duration,'双手放球','Release the ball'],[(releaseAt+air/2)/duration,vertical?'球到达最高点':'球接触墙面',vertical?'Ball at its apex':'Ball contacts the wall'],[catchAt/duration,'双手接回','Catch with both hands'],[endAt/duration,'缓冲完成','Absorb the catch']];
 return {pose,marks,seconds:duration};
}
function throwing(kind:Toss,id:string,name:string,zh:string,guide:string,en:string){const c=rebound(kind);return entry('conditioning',id,name,zh,guide,en,c.seconds,c.pose,c.marks);}
function walk(z0:number,z1:number,t:number):[Vec3,Vec3]{
 const n=Math.ceil(Math.abs(z1-z0)/.38),p=Math.min(2*n-1,Math.floor(t*2*n)),q=t*2*n-p;
 return SIDES.map(([,s],i)=>{const done=Math.floor((p+(i===0?1:0))/2),move=i===p%2;
  return v(s*.21,.07+(move?.09*Math.sin(Math.PI*q)**2:0),z0+(z1-z0)*(done+(move?smooth(q):0))/n);}) as [Vec3,Vec3];
}
const release=v(0,1.91,.05),velocity=v(0,2.65,-1.72),air=(velocity.y+Math.sqrt(velocity.y**2+2*gravity*(release.y-radius)))/gravity;
const landed=add(release,v(0,radius-release.y,velocity.z*air)),pickupZ=landed.z-.42;
function backward(phase:number){
 const t=norm(phase)*8.2,home=v(0,1.12,.34),low=v(0,.56,.39);let ball=home,hand=home,hip=.90,lean=.07,hipZ=0;
 let feet:[Vec3,Vec3]=[v(-.21,.07,0),v(.21,.07,0)];
 if(t<.55){const q=smooth(t/.55);hip-=.21*q;hipZ=-.13*q;lean+=.58*q;ball=blend(home,low,q);hand=ball;}
 else if(t<1.00){const q=(t-.55)/.45,e=smooth(q);hip=.69+.21*e;hipZ=-.13*(1-e);lean=.65-.70*e;ball=hermitePoint(low,release,v(0,0,0),velocity,q,.45);ball.z+=.26*Math.sin(Math.PI*q)**2+.11*Math.sin(Math.PI*frac(q,.65,1))**2;hand=ball;}
 else {ball=t<1+air?add(release,add(mul(velocity,t-1),v(0,-gravity*(t-1)**2/2,0))):landed;
  const reach=v(0,1.12,.34),follow=v(0,1.94,-.045);
  const walkAt=1+air+.10;
  if(t<walkAt){const q=smooth(frac(t,1.07,1.52));lean=-.05+.12*q;hand=blend(follow,reach,q);if(t<1.07)hand=hermitePoint(release,follow,velocity,v(0,0,0),(t-1)/.07,.07);}
  else if(t<4.2){feet=walk(0,pickupZ,frac(t,walkAt,4.2));hipZ=(feet[0].z+feet[1].z)/2;hip=.84+.06*(1-Math.sin(Math.PI*frac(t,walkAt,4.2))**2);hand=add(reach,v(0,hip-.90,hipZ));}
  else {feet=walk(pickupZ,0,frac(t,5.95,8.2));const z=(feet[0].z+feet[1].z)/2,down=smooth(frac(t,4.2,4.95))*(1-smooth(frac(t,5.10,5.95)));
   hip=.90-.47*down;hipZ=z-.15*down;lean=.07+1.06*down;hand=blend(add(home,v(0,0,z)),landed,down);if(t>=4.95)ball=hand;}
 }
 const p=stance500(hip,hipZ,lean,feet);palmBall(p,ball,hand);p.camera={yaw:72,pitch:8,viewBox:'-22 -94 565 447'};return p;
}
const cleanY=cleanChannel([[0,.43],[.18,.69],[.32,.914],[.44,.57],[.64,.90],[.73,.90],[1,.43]]);
const cleanLean=cleanChannel([[0,1.10],[.18,.78],[.32,.09],[.44,.28],[.64,.045],[.73,.045],[1,1.10]]);
const ballY=cleanChannel([[0,.12],[.18,.56],[.32,1.01],[.40,1.04],[.44,.99],[.64,1.32],[.73,1.32],[.90,.53],[1,.12]]);
const ballZ=cleanChannel([[0,.42],[.20,.36],[.32,.31],[.44,.25],[.70,.27],[1,.42]]);
export const ballPower500=[
 throwing('wall-ball','wall-ball-shot','Wall-ball Shot','深蹲抛墙球','深蹲后站起把球推出，球碰到高位墙面后落回双手，接球顺势下蹲。','Drive out of the squat and send the ball to the high wall. Receive it with both hands as you descend.'),
 entry('conditioning','backward-overhead-ball-throw','Backward Overhead Medicine-ball Throw','药球过顶向后抛','面向前方预摆，蹬地伸髋把球从头顶抛向身后；球落稳后走到球旁拾起复位。','Load the hips, extend and release the ball backward overhead. Retrieve the settled ball and carry it back.',8.2,backward,[[0,'面向前方持球','Face forward with the ball'],[.55/8.2,'屈髋预摆','Load the swing'],[1/8.2,'从头顶向身后放球','Release backward overhead'],[(1+air)/8.2,'球落地','Ball lands'],[4.95/8.2,'屈膝拾球','Bend to retrieve the ball']]),
 throwing('scoop','medicine-ball-vertical-scoop','Medicine-ball Vertical Scoop Toss','药球下手垂直抛接','从髋前下摆，伸髋伸膝向上抛出球，再在身前接住缓冲。','Dip with the ball low, extend and scoop it vertically. Receive the falling ball in front.'),
 throwing('kneeling-chest','tall-kneeling-chest-pass','Tall-kneeling Chest Pass','高跪姿药球胸前传球','双膝保持触地，从胸前向墙推出药球，接住反弹球。','Stay tall on both knees. Push from the chest and catch the rebound.'),
 throwing('kneeling-overhead','tall-kneeling-overhead-pass','Tall-kneeling Overhead Pass','高跪姿药球过顶传球','双膝支撑，从头顶向前上方投球，接球后回到高位。','Kneel on both knees, throw forward from overhead and return the caught ball to the high position.'),
 entry('conditioning','medicine-ball-clean','Medicine-ball Clean','药球翻举','从地面提球伸髋，快速下沉到球下方，以胸前接球姿势站起，再还地。','Lift the ball from the floor, extend and pull under it into a squat. Stand holding it at the chest, then lower.',3.8,t=>{const q=norm(t),y=cleanY(q),p=stance500(y,-.15*(.90-y)/.47,cleanLean(q));const ball=v(0,ballY(q),ballZ(q));palmBall(p,ball,ball,radius,.85*smooth(frac(q,.30,.44))*(1-smooth(frac(q,.73,.92))));return p;},[[0,'地面持球','Grip the grounded ball'],[.32,'伸髋提球','Extend the hips'],[.44,'屈膝到球下接住','Pull under and receive'],[.64,'前抱站起','Stand with the ball racked']])
];
