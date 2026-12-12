import {dot,add,blend,BODY,cross,mul,sub,unit,v} from './rig.js';
import type {StudyPose,Vec3} from './rig.js';
import {cycle,SIDES,X,Y,Z} from './expansion-common.js';
import {forefootFrame,legTo,supportHand} from './bodyweight-common.js';
import {groundPose,openHand,restArms} from './mobility-common.js';
import {moveTorso,straightLeg,supineCore} from './core-common.js';
import {applyTorsoCurve,rotateAbout} from './torso-curve.js';
import {pad} from './machine-common.js';
import {raiseArm} from './accessory-upper.js';
import {stabilityBallPikeStudy} from './strength-ball.js';
import {crunch} from './core-flexion.js';
import {fitBall,floorBridge} from './ball-support500.js';
import {stance500} from './power-ball500.js';
import {mid,repetition} from './strength500-tools.js';
import {smooth} from './plyometric-common.js';

function sphere(p:StudyPose,center:Vec3,radius:number,rotation=0){
 p.balls=[{id:'stability-ball',center,radius,rotation}];p.exactSurfaceContours=true;
 p.camera={yaw:64,pitch:14,viewBox:'-65 48 480 310'};return p;
}
function armsForward(p:StudyPose){
 for(const[side,s]of SIDES){
  raiseArm(p,side,v(s*.23,-.65,.72),v(s*.06,.67,.74));
  openHand(p,side,sub(p.joints[`${side}Wrist`],p.joints[`${side}Elbow`]),v(s,0,0));
 }
}
function wallSquat(t:number){
 const a=cycle(t),r=.30,wall=-.82,ball=v(0,1.02-.23*a,wall+r),p=stance500(.88-.33*a,-.09,.02+.07*a,[v(-.18,.07,.10),v(.18,.07,.10)]);
 // The ball must be tangent to the fixed wall and the back at every depth.
 for(let iter=0;iter<2;iter++){
  moveTorso(p,fitBall(p,ball,r,Z));
  for(const[side,s]of SIDES)legTo(p,side,v(s*.18,.07,.095),v(s*.19,0,1));
 }
 armsForward(p);p.apparatus={pads:[{...pad('wall',v(0,1,wall),Y,2,1.3,Z,X,.05),backdrop:true}]};
 return sphere(p,ball,r,-(ball.y-1.02)/r);
}
function walkout(t:number){
 const a=cycle(t),r=.245,ball=v(0,r,.055+.77*a),hip=v(0,.60,-.15+1.54*a);
 const p=groundPose(hip,v(0,Math.sin(-.05),Math.cos(-.05)));
 for(const[side,s]of SIDES)straightLeg(p,side,v(s*.03,-.06,-1),Y);
 liftBody(p,fitBall(p,ball,r,Y,true));
 for(const[side,s]of SIDES){
  const steps=10*a,n=Math.min(9,Math.floor(steps)),local=steps-n,turn=(s<0?0:1);
  const completed=Math.floor((n+1-turn)/2),moving=(n%2)===turn;
  const z=.3894+.308*(completed+(moving?smooth(local):0));
  const lift=moving?.05*Math.sin(Math.PI*local)**2:0;
  supportHand(p,side,v(s*.265,lift,z),v(s*.50,.12,-.7));
 }
 sphere(p,ball,r,(ball.z-.055)/r);
 p.camera={yaw:64,pitch:14,viewBox:'-120 100 535 285'};return p;
}
function tuck(t:number){
 const a=cycle(t),p=stabilityBallPikeStudy.pose(0),b=p.balls![0],ball=add(b.center,v(0,0,.285*a)),hip=mid(p,'Hip'),sh=mid(p,'Shoulder');
 const dir=unit(sub(sh,hip)),ang=Math.atan2(dir.y,dir.z)-.23*a,newDir=v(0,Math.sin(ang),Math.cos(ang)),newHip=sub(sh,mul(newDir,BODY.torso));
 for(const[side,s]of SIDES)p.joints[`${side}Hip`]=add(newHip,v(s*.10,0,0));
 applyTorsoCurve(p,{pelvisUp:newDir,flexion:0});
 for(const[side]of SIDES){const f=p.footFrames![side]!,roll=.98*a;
  const ankle=add(ball,rotateAbout(sub(p.joints[`${side}Ankle`],b.center),X,roll));
  legTo(p,side,ankle,v(.0,-1,.54),rotateAbout(f.forward,X,roll),rotateAbout(f.normal,X,roll));}
 return sphere(p,ball,b.radius,.285*a/b.radius);
}
function reverse(t:number){
 const a=cycle(t),r=.25,ball=v(0,r,0),hip=v(0,.56,-.17),up=unit(v(0,-.19,1)),p=groundPose(hip,up);
 for(const[side,s]of SIDES){const angle=.47-.61*a,d=unit(v(s*.055,-Math.sin(angle),-Math.cos(angle)));
  straightLeg(p,side,d,Y);
 }
 liftBody(p,fitBall(p,ball,r,Y));
 for(const[side,s]of SIDES)supportHand(p,side,v(s*.27,0,.47),v(s*.5,.10,-.65));
 return sphere(p,ball,r);
}
function bridge(t:number){
 const a=cycle(t),r=.26,p=floorBridge(.07+.746*a,'outline'),ball=v(0,r,.70);
 for(const[side,s]of SIDES){
  const normal=unit(v(s*.36,.79,-.48)),forward=unit(sub(Z,mul(normal,normal.z)));
  const heel=add(ball,mul(normal,r)),ankle=add(heel,add(mul(normal,.07),mul(forward,.065)));
  legTo(p,side,ankle,Y,forward,normal);
 }
 return sphere(p,ball,r);
}
function liftBody(p:StudyPose,delta:Vec3){
 for(const k of Object.keys(p.joints) as (keyof typeof p.joints)[])p.joints[k]=add(p.joints[k],delta);
 for(const[side]of SIDES){const h=p.handContacts?.[side];if(h)h.center=add(h.center,delta);}
 delete p.groundContacts;
}
function ballCrunch(t:number){
 const p=crunch.pose(t),r=.3,ball=v(0,r,-.03);
 for(let iter=0;iter<2;iter++){
  liftBody(p,fitBall(p,ball,r,Y));
  for(const[side,s]of SIDES)legTo(p,side,v(s*.22,.07,.57),Y);
 }
 return sphere(p,ball,r);
}
function transfer(t:number){
 const q=t-Math.floor(t),half=q<.5?q*2:2-2*q,r=.21,passing=half<=.52;
 const part=passing?half/.52:(half-.52)/.48,e=smooth(part),g=passing?e:1-e,p=supineCore(.27+.86*g*g);
 const theta=.30+2*g,R=.605-.08*g,hand=add(mid(p,'Shoulder'),v(0,R*Math.sin(theta),-R*Math.cos(theta)));
 const meet=v(0,.765243,.113489),far=v(0,.245,.994),ball=passing?hand:blend(meet,far,e);
 if(!passing)ball.y+=.115*Math.sin(Math.PI*part)**2;
 for(const[side,s]of SIDES){
  const pitch=.9+1.75*g,forward=v(0,Math.sin(pitch),Math.cos(pitch)),normal=v(0,Math.cos(pitch),-Math.sin(pitch));
  const offset=add(v(s*(r+.053),0,0),add(mul(forward,-.085),mul(normal,.045)));
  let ankle=add(ball,offset);
  if(passing){
   ankle=blend(v(s*.263,.13,.95),add(meet,offset),e);
   ankle.y+=.13*Math.sin(Math.PI*part)**2;
  }
  const leg=sub(ankle,p.joints[`${side}Hip`]);
  legTo(p,side,ankle,v(s*.33,leg.z,-leg.y),forward,normal);
  const palm=unit(v(s,.1*g*g,-g*g)),back=mul(Z,-1);
  supportHand(p,side,add(hand,mul(palm,r)),v(s*.7,.75,-.30),unit(sub(back,mul(palm,dot(back,palm)))),palm);
 }
 return sphere(p,ball,r);
}
function rotateBack(t:number){
 const a=cycle(t),r=.31,p=groundPose(v(0,.666,.28),v(0,0,-1)),angle=.89*a,up=v(0,0,-1);
 applyTorsoCurve(p,{pelvisUp:up,flexion:0,twist:angle});
 const ball=v(0,r,-.16);
 for(let iter=0;iter<2;iter++){
  for(const[side,s]of SIDES)legTo(p,side,v(s*.23,.07,.58),Y);
  moveTorso(p,fitBall(p,ball,r,Y));
 }
 for(const[side,s]of SIDES){
  legTo(p,side,v(s*.23,.07,.58),Y);
  const out=v(Math.sin(angle),Math.cos(angle),0);
  const across=v(Math.cos(angle),-Math.sin(angle),0);
  const reach=unit(sub(out,mul(across,s*.30)));
  raiseArm(p,side,reach,reach);
  openHand(p,side,reach,mul(across,-s));
 }
 return sphere(p,ball,r);
}
function ballPush(t:number){
 const a=cycle(t),r=.28,ball=v(0,r,.51),pitch=forefootFrame(-.90),ankle=v(0,pitch.height,-.73),rise=1.0475-.3085*a;
 const tilt=Math.asin((rise-ankle.y)/1.35),up=v(0,Math.sin(tilt),Math.cos(tilt)),hip=add(ankle,mul(up,.859)),p=groundPose(hip,up);
 for(const[side,s]of SIDES){legTo(p,side,add(ankle,v(s*.14,0,0)),up,pitch.forward,pitch.normal);
  const n=unit(v(s*.64,.78,.06)),along=unit(cross(n,X));
  supportHand(p,side,add(ball,mul(n,r)),v(s*.85,.22,-.72),along,n);
 }
 return sphere(p,ball,r);
}
function march(t:number){
 const a=Math.sin(2*Math.PI*t),r=.32,ball=v(0,r,-.105),hip=v(.032*a,2*r+.106,0),p=groundPose(hip,Y);
 for(let iter=0;iter<6;iter++){
  for(const[side,s]of SIDES){const lift=Math.max(0,s*a)**2;legTo(p,side,v(s*.20,.07+.22*lift,.38+.07*lift),Z);}
  if(iter<5)moveTorso(p,fitBall(p,ball,r,Y,true));
 }
 restArms(p);return sphere(p,ball,r);
}
type Row=[string,string,string,string,string,(t:number)=>StudyPose,[string,string],[string,string]];
const studies:Row[]=[
 ['stability-ball-wall-squat','Stability Ball Wall Squat','瑞士球靠墙深蹲','背部将球贴在墙上，下蹲或站起时球沿墙滚动。','Trap the ball between the back and wall and roll it down and up as the knees bend and straighten.',wallSquat,['靠球站立','Stand against the ball'],['沿墙下蹲','Roll down the wall']],
 ['stability-ball-prone-walkout','Stability Ball Prone Walkout','瑞士球俯卧手走','从俯卧支撑在球上开始，交替向前移掌，球沿腹部和大腿滚向小腿，再走回。','Walk the hands forward alternately, letting the ball roll from the trunk toward the lower legs; walk back.',walkout,['胸腹靠球','Support the trunk'],['双掌向前走','Walk the hands out']],
 ['stability-ball-knee-tuck','Stability Ball Knee Tuck','瑞士球俯撑收膝','双手撑地，双腿同时弯曲，脚带着球向胸前滚近。','Keep the hands planted and roll the ball inward by bending both hips and knees.',tuck,['伸腿支球','Extend the legs over the ball'],['双膝收近','Roll the knees inward']],
 ['stability-ball-reverse-extension','Stability Ball Reverse Extension','瑞士球俯卧反向挺身','腹部靠球、双掌撑地，双腿从较低处向后抬起，再受控下降。','Support the abdomen on the ball, plant both hands and raise the legs behind the hips.',reverse,['双腿下斜','Lower the legs'],['向后抬腿','Raise behind the hips']],
 ['stability-ball-glute-bridge','Stability Ball Glute Bridge','瑞士球双跟臀桥','双脚后跟压球，肩背着地，抬髋形成臀桥后降下。','Press the heels into the ball and lift the hips while the upper back stays on the floor.',bridge,['双跟压球','Set the heels'],['抬髋成桥','Bridge up']],
 ['stability-ball-crunch','Stability Ball Crunch','瑞士球卷腹','球承托腰背、双脚着地，将胸廓卷向骨盆，再展开回球面。','Keep both feet planted, curl the rib cage toward the pelvis and return over the ball.',ballCrunch,['背靠球面','Rest the back on the ball'],['卷起胸廓','Curl up']],
 ['stability-ball-hand-to-foot-pass','Stability Ball Hand-to-foot Pass','仰卧手脚传瑞士球','双手持球、腿部抬起，在身体上方把球传给双脚，再受控展开并反向传回。','Meet above the trunk, pass the ball between hands and feet and extend before passing it back.',transfer,['双手托球','Hold in the hands'],['转由双脚夹球','Hold with the feet']],
 ['stability-ball-upper-back-rotation','Stability Ball Upper-back Rotation','瑞士球仰卧转肩','肩背支球，伸臂朝上，保持双脚落地同时转动肩部，使球面承重点移向一侧。','Support the upper back on the ball and turn the shoulders toward one side with the feet planted.',rotateBack,['双手向上','Reach up'],['转向一侧','Turn to one side']],
 ['stability-ball-hands-on-push-up','Hands-on-ball Push-up','双手撑瑞士球俯卧撑','双掌贴球上侧，前脚掌撑地，保持长身线屈肘下降再推起。','Set both palms on the upper sides of the ball, lower the chest and press back up.',ballPush,['掌撑球面','Support on the ball'],['屈肘下降','Lower the chest']],
 ['stability-ball-seated-march','Seated Stability Ball March','坐球交替提膝','坐在球上，交替抬起左右膝，另一脚保持着地。','Sit on the ball and alternately lift one knee while keeping the other foot on the floor.',march,['坐稳','Sit tall'],['换侧提膝','Switch sides']]
];
export const swiss500=studies.map(([id,en,zh,guide,english,pose,start,peak])=>repetition('strength',id,en,zh,guide,english,4.4,pose,start,peak,
 id.endsWith('seated-march')?[[0,'双脚落地','Set both feet'],[.25,'右腿提膝','Raise the right knee'],[.50,'经过中央','Pass through center'],[.75,'左腿提膝','Raise the left knee']]:
 id.endsWith('foot-pass')?[[0,'双手持球','Ball in the hands'],[.26,'手脚交接','Transfer to the feet'],[.50,'双脚控球','Ball between the feet'],[.74,'重新接球','Receive with the hands']]:undefined));
