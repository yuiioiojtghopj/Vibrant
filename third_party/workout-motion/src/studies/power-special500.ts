import { sagittalLegFloor } from './floor-contact.js';
import { add,bendJoint,blend,BODY,mul,unit,v } from './rig.js';
import {SIDES,X,Y,Z} from './expansion-common.js';
import { legTo,supportHand } from './bodyweight-common.js';
import { plyometricPushUpStudy } from './plyometric-upper320.js';
import { stance500,palmBall } from './power-ball500.js';
import { frame,absorb,between,flightVelocity,frac,hermite,hermitePoint,jumpPose,norm,smooth } from './plyometric-common.js';
import { contactFlight } from './plyometric320-common.js';
import { pad } from './machine-common.js';
import {trackKnee} from './strength500-tools.js';
import { entry } from './catalog500-entry.js';
const knees=[v(-.10,.145,-.4925),v(.10,.145,-.4925)] as const;
function kneelingFrame(angle:number,arm:number){
 return frame(v(0,.043+.445*Math.cos(angle),-.08-.445*Math.sin(angle)),[...knees],.12+.23*angle,arm,.45);
}
function jumpUp(t:number){
 const p=norm(t),duration=3.33,air=.12*duration,angle=.88,high=kneelingFrame(angle,1.58),start=kneelingFrame(.25,.17);
 const vy=(.68-high.hip.y)/air+9.81*air/2,forwardSpeed=vy/Math.tan(angle);
 const travelZ=high.hip.z+air*forwardSpeed,feet=[v(-.17,.07,travelZ+.05),v(.17,.07,travelZ+.05)] as [ReturnType<typeof v>,ReturnType<typeof v>];
 const landing=frame(v(0,.68,travelZ),feet,.34,.75,.6),deep=frame(v(0,.51,travelZ+.02),feet,.46,.62,.65);
 const tall=frame(v(0,.87,travelZ+.02),feet,.04,.12,.5),half=frame(v(0,.49,.03),[knees[0],feet[1]],.12,.30,.65);
 const vel=flightVelocity(high,landing,air);
 let f=p<.19?kneelingFrame(.25+.98*smooth(p/.19),.17-.89*smooth(p/.19)):
  p<.24?kneelingFrame(hermite(1.23,angle,0,-vy/(.445*Math.sin(angle)),frac(p,.19,.24),.05*duration),-.72+2.30*smooth(frac(p,.19,.24))):
  p<.36?contactFlight(high,landing,frac(p,.24,.36),air,.19):
  p<.43?absorb(landing,deep,frac(p,.36,.43),.07*duration,add(vel,v(0,-9.81*air,0)),feet):
  p<.55?between(deep,tall,frac(p,.43,.55)):
  p<.75?between(tall,half,frac(p,.55,.75)):between(half,start,frac(p,.75,.95));
 if(p>=.55&&p<.75)f.ankles[0].y+=.28*Math.sin(Math.PI*frac(p,.55,.75))**2;
 if(p>=.75)f.ankles[1].y+=.24*Math.sin(Math.PI*frac(p,.75,.95))**2;
 // Lift the pelvis just enough for the complete kneecap contour to clear the floor.
 const clearance=(rise:number)=>Math.min(...SIDES.map(([,sign],i)=>{
  const hip=add(f.hip,v(sign*BODY.hipHalf,rise,0)),ankle=f.ankles[i];
  return sagittalLegFloor(hip,bendJoint(hip,ankle,BODY.thigh,BODY.shin,Z),ankle);
 }));
 if((p<.24||p>.75)&&clearance(0)<.0004){
  let low=0,high=.015;
  for(let k=0;k<18;k++){const d=(low+high)/2;if(clearance(d)<.0004)low=d;else high=d;}
  f.hip=add(f.hip,v(0,high,0));
 }
 // Fold the forearms during the low forward swing so the fingertips clear the floor.
 const armLift=Math.sin(Math.PI*frac(p,.184,.240))**2;
 f.elbows=f.elbows.map(a=>a+1.30*armLift) as [number,number];
 const pose=jumpPose(f);
 for(const[i,[side]] of SIDES.entries()){
  const folded=p<=.24?1:p<.36?1-smooth(frac(p,.24,.36)):i===0?smooth(frac(p,.55,.75)):smooth(frac(p,.75,.95));
  const pitch=-2.0928*folded,forward=v(0,Math.sin(pitch),Math.cos(pitch)),normal=v(0,Math.cos(pitch),-Math.sin(pitch));
  legTo(pose,side,f.ankles[i],Z,forward,normal);
 }
 pose.camera={yaw:68,pitch:10,viewBox:'-45 -18 470 385'};return pose;
}
function clap(t:number){const p=plyometricPushUpStudy.pose(t),s=norm(t)*1.35,a=Math.sin(Math.PI*frac(s,.51,.79))**2;
 for(const[side,sign]of SIDES){const f=p.handContacts![side]!,n=unit(v(sign*a,1-a,0)),centerX=(1-a)*.27+a*.014;
  supportHand(p,side,v(sign*(centerX-.014*Math.abs(n.x)),f.center.y-.014+.20*a,.52),v(sign*.8,.15,-.6),Z,n);}
 return p;
}
function sideSlam(t:number){
 const q=norm(t),lift=smooth(frac(q,0,.22)),hit=smooth(frac(q,.22,.38)),gather=smooth(frac(q,.50,.62)),up=smooth(frac(q,.62,1));
 const hx=.38*hit*(1-up),low=hit*(1-up),p=stance500(.90-.49*low,-.13*low,.04+(.90+.12*gather)*low);
 for(const k of Object.keys(p.joints) as (keyof typeof p.joints)[])if(!k.endsWith('Ankle')&&!k.endsWith('Toe'))p.joints[k]=add(p.joints[k],v(hx,0,0));
 for(const[side,s]of SIDES){
  const toe=v(s*Math.sin(.16),0,Math.cos(.16));
  legTo(p,side,v(s<0?-.24:.35,.07,0),Z,toe,Y);trackKnee(p,side,toe,1);
 }
 const home=v(0,1.15,.37),top=v(-.12,1.79,.34),release=v(.43,.60,.636),floor=v(.46,.12,.525),air=(.42-.38)*3;
 const velocity=v((floor.x-release.x)/air,(floor.y-release.y)/air+9.81*air/2,(floor.z-release.z)/air);
 const ball=q<.22?blend(home,top,lift):q<.38?hermitePoint(top,release,v(0,0,0),velocity,frac(q,.22,.38),.16*3):q<.42?add(add(release,mul(velocity,(q-.38)*3)),v(0,-9.81*((q-.38)*3)**2/2,0)):blend(floor,home,up);
 if(q>=.22&&q<.38)ball.z+=.15*Math.sin(Math.PI*frac(q,.22,.38))**2;
 const coast=Math.min(.085,Math.max(0,(q-.38)*3));
 const follow=add(release,mul(velocity,coast-coast*coast/(2*.085)));
 const hand=q>=.38&&q<.62?blend(follow,floor,gather):ball;
 palmBall(p,ball,hand);
 if(q>=.38&&q<.62){const spread=.08*Math.sin(Math.PI*frac(q,.38,.62))**2;
  for(const[side,sign] of SIDES){const n=v(sign,0,0);supportHand(p,side,add(hand,mul(n,.12+spread)),v(sign,-.22,-.1),Z,n);}}
 return p;
}
function shotPut(t:number){
 const q=norm(t),drive=smooth(frac(q,.12,.33)),returning=smooth(frac(q,.59,.87)),push=drive*(1-returning),p=stance500(.80+.10*push,-.08*(1-push),.16-.13*push);
 const start=v(.30,1.24,.245),out=v(.25,1.40,.732),air=.26*1.8,speed=2.25,vy=9.81*air/2;
 const releaseVelocity=v(0,vy,speed),catchVelocity=v(0,-vy,-speed);
 const ball=q<.33?hermitePoint(start,out,v(0,0,0),releaseVelocity,frac(q,.12,.33),.21*1.8):q<.59?{...out}:hermitePoint(out,start,catchVelocity,v(0,0,0),frac(q,.59,.87),.28*1.8);
 let hand=ball;
 if(q>.33&&q<.59){const f=(q-.33)*1.8,time=Math.min(f,air-f),edge=Math.min(.009,time);ball.z+=speed*time;ball.y+=9.81*f*(air-f)/2;hand=add(out,v(0,vy*(edge-edge*edge/.018),speed*(edge-edge*edge/.018)));}
 const normal=unit(v(.30,0,-1)),along=Y;
 supportHand(p,'right',add(hand,mul(normal,.12)),v(.9,-.4,-.15),along,normal);
 const reach=smooth(frac(q,.12,.29))*(1-smooth(frac(q,.59,.87)));
 const leftSurface=blend(add(ball,v(-.12,0,0)),v(-.36,1.13,.32),reach);
 supportHand(p,'left',leftSurface,v(-1,0,.2),Z,v(-1,0,0));
 p.balls=[{id:'medicine-ball',center:ball,radius:.12,rotation:0}];
 p.apparatus={pads:[{...pad('rebound-wall',v(0,1.1,out.z+speed*air/2+.12),Y,2.2,1.3,mul(Z,-1),X,.055),backdrop:true}]};p.camera={yaw:61,pitch:11,viewBox:'-65 -30 485 400'};return p;
}
export const specialPower500=[
 entry('plyometric','kneeling-jump-to-feet','Kneeling Jump to Feet','跪姿起跳落蹲','从双膝着地开始，摆臂伸髋，腾空把双脚收至身下，在蹲姿接回后逐膝复位。','Start on both knees. Swing the arms, extend the hips and pull both feet under the body to land in a squat.',3.33,jumpUp,[[0,'双膝准备','Start on the knees'],[.19,'预摆','Swing back'],[.30,'向前收脚','Pull the feet under'],[.36,'双脚落蹲','Land in a squat'],[.75,'逐膝复位','Reset one knee at a time']]),
 entry('plyometric','clap-push-up','Clap Push-up','击掌俯卧撑','快速推地，在双手离地时胸前击掌，分开双手回到落点缓冲。','Push off, clap in front of the chest, then separate the hands and absorb the landing.',1.35,clap,[[0,'高平板','Start in plank'],[.36/1.35,'屈肘','Lower'],[.65/1.35,'空中击掌','Clap in flight'],[.79/1.35,'双手着地','Land on the hands']]),
 entry('conditioning','medicine-ball-side-slam','Medicine-ball Side Slam','药球侧向砸地','将球举至一侧头顶，斜向下砸到对侧脚旁，再俯身拾回。','Lift over one side and slam diagonally beside the opposite foot. Gather the ball to reset.',3,sideSlam,[[0,'身前持球','Hold in front'],[.22,'侧上方蓄力','Load overhead'],[.38,'斜向下放球','Release diagonally'],[.42,'球落在脚旁','Ball hits beside the foot'],[.62,'拾球','Gather the ball']]),
 entry('conditioning','single-arm-medicine-ball-shot-put','Medicine-ball Shot Put','药球单臂推投','双手将球置于右肩前，辅助手放开，右手向墙推出并接回反弹球。','Set the ball at the right shoulder. Release the guide hand, drive the ball to the wall and receive the rebound.',1.8,shotPut,[[0,'肩前托球','Set at the shoulder'],[.33,'单臂推投','Release with one arm'],[.46,'碰墙','Hit the wall'],[.59,'接住回弹','Receive the rebound']])
];
