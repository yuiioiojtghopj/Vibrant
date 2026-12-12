import {add,blend,length,sub,unit,v} from './rig.js';
import {SIDES,Z} from './expansion-common.js';
import {legTo} from './bodyweight-common.js';
import {raiseArm} from './accessory-upper.js';
import {burpeeStudy} from './conditioning-floor.js';
import {rod,roller} from './machine-common.js';
import {stance500} from './power-ball500.js';
import {grasp,repetition} from './strength500-tools.js';
import {frac,norm,smooth} from './plyometric-common.js';
const tau=2*Math.PI;
function stepAcross(t:number){
 const half=norm(t)*2,q=half%1,sign=half<1?1:-1;
 const contact=(side:number)=>{
  const leading=side===sign,start=leading?-.363:-.60,board=leading?.116:-.116,far=leading?.60:.363;
  const footPath=(a:number,b:number,y0:number,y1:number,f:number)=>{
   const cross=smooth(frac(f,.19,.81)),crest=Math.max(y0,y1)+.085;
   const y=y0+(crest-y0)*smooth(frac(f,0,.21))-(crest-y1)*smooth(frac(f,.79,1));
   return v(sign*(a+(b-a)*cross),.07+y,side*.025);
  };
  const lift=frac(q,leading?.03:.30,leading?.165:.435),down=frac(q,leading?.565:.835,leading?.700:.970);
  return down>0?footPath(board,far,.205,0,down):footPath(start,board,0,.205,lift);
 };
 const left=contact(-1),right=contact(1);
 const lead=sign>0?right:left,trail=sign>0?left:right;
 const w=smooth(frac(q,.165,.30))-smooth(frac(q,.435,.565))+smooth(frac(q,.700,.835));
 const balance=trail.x+(lead.x-trail.x)*w,hipX=balance+.18*(balance-(left.x+right.x)/2),depth=Math.min(left.y,right.y)-.07,height=.790+.17*(depth/.205)+.025*Math.cos(q*tau*2);
 const maxHeight=(ankle:typeof left,s:number)=>ankle.y+Math.sqrt(.866**2-(hipX+s*.10-ankle.x)**2-ankle.z**2);
 const hipY=Math.min(height,maxHeight(left,-1),maxHeight(right,1));
 const p=stance500(.80,0,.105);
 for(const k of Object.keys(p.joints)as (keyof typeof p.joints)[])p.joints[k]=add(p.joints[k],v(hipX,hipY-.80,0));
 for(const[side,s]of SIDES){legTo(p,side,s<0?left:right,v(s*.15,0,1));const swing=s*.25*Math.sin(tau*q*2)*sign;
  raiseArm(p,side,unit(v(s*.25,-1,swing)),unit(v(s*.15,-.35,1)));}
 p.boxes=[{id:'low-step',center:v(0,0,.03),width:.44,depth:.5,height:.205}];
 p.camera={yaw:29,pitch:14,viewBox:'-58 -15 465 395'};return p;
}
function overBar(t:number){
 const n=norm(t)*2,q=n%1,s=n<1?1:-1,p=burpeeStudy.pose(q);
 const takeoff=.82,landing=.92,ramp=.045,speed=.84/(landing-takeoff+ramp);
 const rampUp=frac(q,takeoff-ramp,takeoff),air=frac(q,takeoff,landing),rampDown=frac(q,landing,landing+ramp);
 const travel=speed*(ramp*rampUp*rampUp/2+(landing-takeoff)*air+ramp*(rampDown-rampDown*rampDown/2));
 const x=s*(-.42+travel);
 for(const key of Object.keys(p.joints)as (keyof typeof p.joints)[])p.joints[key]=add(p.joints[key],v(x,0,0));
 for(const hand of Object.values(p.handContacts??{}))hand.center=add(hand.center,v(x,0,0));
 if(q>takeoff-ramp&&q<landing+ramp){
  const relative=s*(.84*smooth(air)-travel);
  const drop=.043*smooth(rampUp)*(1-smooth(rampDown));
  for(const k of ['leftShoulder','rightShoulder','leftHip','rightHip','leftElbow','rightElbow','leftWrist','rightWrist','head','neck'] as const)p.joints[k].y-=drop;
  for(const hand of Object.values(p.handContacts??{}))hand.center.y-=drop;
  for(const[side]of SIDES){
   const ankle=p.joints[`${side}Ankle`],knee=p.joints[`${side}Knee`],hip=p.joints[`${side}Hip`];
   const f=p.footFrames?.[side],angle=p.footPitch?.[side]??0;
   legTo(p,side,add(ankle,v(relative,0,0)),sub(knee,hip),f?.forward??v(0,Math.sin(angle),Math.cos(angle)),f?.normal??v(0,Math.cos(angle),-Math.sin(angle)));
  }
 }
 const z=.02;p.apparatus={rods:[rod('jump-bar',v(0,.065,z-.72),v(0,.065,z+.72),.013)],rollers:[-.61,.61].map((d,i)=>roller('plate-'+i,v(0,.065,z+d),.05,.065,Z))};
 p.camera={yaw:32,pitch:17,viewBox:'-80 -65 525 464'};return p;
}
function battle(t:number,circles:boolean){
 const a=tau*t,p=stance500(.814+.013*Math.cos(2*a),-.105,.26),rods=[];
 for(const[side,s]of SIDES){
  const z=3.03,center=v(s*(.437+.09*Math.sin(a)),.915+(circles?.11*Math.cos(a):.015*Math.cos(2*a)),.25);
  grasp(p,side,center,Z,circles?v(s*.8,-.2,1):v(s*.84,-.65,-.36));
  if(circles)Object.assign(p.handholds![side]!,{grip:'neutral',palmNormal:v(-s,0,0),thumb:Z});
  const exit=add(center,v(0,0,.135)),anchor=v(s*.44,.042,z);
  rods.push(rod(side+'-handle',sub(center,v(0,0,.071)),exit,.021));
  // Phase travels from the driven handle toward the bolt. Solve the wave
  // amplitude for the fixed material length of each complete strand.
  const nodes=(amp:number)=>Array.from({length:49},(_,i)=>{
   const u=i/48,theta=a-2*tau*u,fade=Math.sin(Math.PI*u);
   const c=blend(exit,anchor,u),h=circles?amp*.55*fade*Math.cos(theta):0;
   c.x+=s*amp*fade*Math.sin(theta);c.y+=h;return c;
  });
  let lo=.02,hi=.44;for(let k=0;k<19;k++){const m=(lo+hi)/2,path=nodes(m);let sum=0;
   for(let j=1;j<path.length;j++)sum+=length(sub(path[j],path[j-1]));if(sum<3.12)lo=m;else hi=m;}
  const path=nodes((hi+lo)/2);for(let j=0;j<48;j++)rods.push(rod(side+'-strand-'+j,path[j],path[j+1],.019));
 }
 rods.push(rod('floor-anchor',v(-.52,.037,3.03),v(.52,.037,3.03),.037));p.apparatus={rods};
 p.camera={yaw:53,pitch:25,viewBox:'-205 85 460 375'};return p;
}
export const conditioningEnd500=[
 repetition('conditioning','lateral-box-step-over','Lateral Box Step-over','侧向交替跨台','从台侧依次踩上低台，再从另一侧逐脚下台，换向重复。','Step onto the box sideways and descend on the opposite side one foot at a time, then reverse direction.',5.0,stepAcross,['站在台侧','Start beside the box'],['逐脚下台','Step down'],[[0,'左侧起步','Start on the left'],[.245,'双脚上台','Both feet on the box'],[.50,'落到右侧','Arrive on the right'],[.745,'反向跨回','Step back across']]),
 repetition('conditioning','burpee-over-bar','Burpee Over Bar','波比侧跳过杠','在杠侧下蹲撑地、俯卧撑并收脚，两脚同时侧跳过杠，在另一侧重复。','Perform the burpee beside the bar and jump sideways over it with both feet before repeating on the far side.',9,overBar,['杠侧站立','Stand next to the bar'],['跳过杠铃','Jump the bar'],[[0,'杠侧起步','Start beside the bar'],[.20,'俯卧撑','Push-up'],[.435,'向右越杠','Jump to the right'],[.70,'另一侧俯卧撑','Push-up on the far side'],[.935,'向左越杠','Jump back to the left']]),
 repetition('conditioning','battle-rope-snakes','Battle Rope Snakes','战绳水平蛇形摆','半蹲站稳，左右手在水平面内同步向外再向内摆，蛇形波传向固定端。','Stand in a partial squat and sweep the hands out and in to send lateral waves toward the anchor.',1.35,t=>battle(t,false),['半蹲持绳','Set the stance'],['水平摆绳','Sweep horizontally'],[[0,'开始外摆','Start the outward sweep'],[.25,'向两侧分开','Sweep apart'],[.50,'向内收回','Sweep inward'],[.75,'双手靠拢','Bring hands closer']]),
 repetition('conditioning','battle-rope-outside-circles','Battle Rope Outside Circles','战绳双臂向外绕圈','两手从高位向各自外侧绕下，再向内向上回到起点，让环形波沿绳身传播。','Circle each hand outward from the top, down, in and up to send spirals along both ropes.',1.45,t=>battle(t,true),['从上方向外绕','Circle outward from the top'],['向下绕回','Circle down and in'],[[0,'双手在上','Hands high'],[.25,'向外画圈','Circle out'],[.50,'绕至下方','Reach the bottom'],[.75,'向内提起','Return inward and up']])
];
