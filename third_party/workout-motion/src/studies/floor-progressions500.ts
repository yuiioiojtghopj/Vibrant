import {add,blend,BODY,mul,sub,unit,v} from './rig.js';
import type {StudyPose} from './rig.js';
import {cycle,SIDES,X,Y,Z} from './expansion-common.js';
import {forefootFrame,legTo,plankPose,supportHand} from './bodyweight-common.js';
import {groundPose,restArms} from './mobility-common.js';
import {rotateAbout} from './torso-curve.js';
import {pullupStudy} from './pullup.js';
import {forearmPlank} from './core-stability.js';
import {sidePlankStudy} from './bodyweight-floor.js';
import {grasp,mid,repetition,trackKnee} from './strength500-tools.js';
import {roller,pad} from './machine-common.js';
import {stance500} from './power-ball500.js';
import {frac,norm,smooth} from './plyometric-common.js';

function negative(t:number){
 const q=norm(t),lower=smooth(frac(q,.14,.71)),step=smooth(frac(q,.74,.94)),high=1-lower+step;
 const p=pullupStudy.pose(Math.acos(1-2*high)/(2*Math.PI)),height=.69,plant=v(.25,height+.07,.345);
 const pullAway=smooth(frac(q,.04,.14))*(1-smooth(frac(q,.68,.77)));
 const relaxed=p.joints.rightAnkle,ankle=blend(plant,relaxed,smooth(frac(pullAway,.16,.52)));
 ankle.y=plant.y+.084*smooth(frac(pullAway,0,.16))+(relaxed.y-plant.y-.084)*smooth(frac(pullAway,.52,1));
 legTo(p,'right',ankle,v(.28,0,1));legTo(p,'left',p.joints.leftAnkle,Z);trackKnee(p,'right');
 for(const[side,sign]of SIDES){
  const center=add(p.bar!.center,v(sign*.40,0,0));
  grasp(p,side,center,X,v(sign*.40,-.40,-.20));
  p.handholds![side]!.thumb=mul(X,-sign);
 }
 p.boxes=[{id:'assistance-step',center:v(.3065,0,.426),width:.235,depth:.302,height}];
 p.camera={yaw:44,pitch:10,viewBox:'-60 -43 480 417'};return p;
}
function threeWay(t:number){
 const q=norm(t)*3,i=Math.floor(q),f=Math.sin(Math.PI*(q-i))**2,directions=[v(.03,0,.43),v(.44,0,.04),v(.23,0,-.38)];
 const p=stance500(.89-.18*f,-.045*f,.05+.22*f),d=directions[i%3],free=add(v(.09,.07,0),mul(d,f));
 const shift=v(-.157,0,0);
 for(const k of ['leftHip','rightHip','leftShoulder','rightShoulder','neck','head'] as const)p.joints[k]=add(p.joints[k],shift);
 const shoe=forefootFrame(-.49*f);free.y=shoe.height+.065*(1-f);
 legTo(p,'left',v(-.16,.07,0),Z);legTo(p,'right',free,v(.12,0,1),shoe.forward,shoe.normal);
 restArms(p);return p;
}
function slider(t:number){
 const a=cycle(t),x=.235*a,hip=v(x,.877-.28*a,-.12*a),p=groundPose(hip,v(0,Math.cos(.12+.3*a),Math.sin(.12+.3*a)));
 const right=v(.28,.07,0),left=v(-.17-.31*a,.089,0);
 legTo(p,'right',right,v(.32,0,1));legTo(p,'left',left,v(-.25,0,1));trackKnee(p,'right');
 p.apparatus={rollers:[roller('sliding-disc',add(left,v(0,-.0795,.055)),.019,.15,Y)]};restArms(p);p.camera={yaw:24,pitch:12,viewBox:'-48 -15 430 375'};return p;
}
function bodySaw(t:number){
 const a=cycle(t),p=forearmPlank.pose(0),swing=-.46*a,sh0=mid(p,'Shoulder'),e=p.joints.rightElbow;
 const sh=v(0,e.y+BODY.upperArm*Math.cos(swing),sh0.z+BODY.upperArm*Math.sin(swing)),delta=sub(sh,sh0);
 for(const k of ['leftHip','rightHip','leftShoulder','rightShoulder','neck','head','leftKnee','rightKnee','leftAnkle','rightAnkle','leftToe','rightToe'] as const)p.joints[k]=add(p.joints[k],delta);
 for(const[side]of SIDES){const f=forefootFrame(),at=p.joints[`${side}Ankle`];
  legTo(p,side,v(at.x,f.height+.017,at.z),v(0,-1,0),f.forward,f.normal);
  const tip=add(p.joints[`${side}Ankle`],add(mul(f.forward,.19),mul(f.normal,-.07)));
  p.apparatus={rollers:[...p.apparatus?.rollers??[],roller(side+'-slider',v(tip.x,.0085,tip.z),.017,.095,Y)]};
 }return p;
}
function wallWalk(t:number){
 const a=cycle(t),steps=8,segment=Math.min(steps-1,Math.floor(a*steps)),progress=smooth(a*steps-segment);
 const angleAt=(index:number)=>-.30+1.69*index/steps;
 // Each diagonal pair completes a step while its opposite pair stays planted.

 const targets=SIDES.map(([,sign])=>{
  const moving=(segment%2===0)===(sign===1);
  const index=moving?Math.max(0,segment-1)+progress*(segment===0?1:2):segment;
  const footIndex=!moving?Math.max(0,segment-1)+progress*(segment===0?1:2):segment;
  return {hand:angleAt(index),foot:angleAt(footIndex),swing:moving};
 });
 const angle=angleAt(segment+progress),up=v(0,-Math.sin(angle),Math.cos(angle)),sh=v(0,.545,1.24*Math.cos(angle)+.12+.30*a*a);
 const wristZ=targets.map(step=>1.24*Math.cos(step.hand)+.12+.30*((step.hand+.30)/1.69)**2-.05);
 const open=smooth(frac(a,.62,.96)),halfStep=(wristZ[0]-wristZ[1])/2;
 sh.z+=((wristZ[0]+wristZ[1])/2-sh.z)*open;
 sh.y+=(.038+Math.sqrt(.587**2-.04**2-halfStep**2)-sh.y)*open;
 const hip=sub(sh,mul(up,BODY.torso)),p=groundPose(hip,up);
 for(const[i,[side,s]]of SIDES.entries()){
  const step=targets[i],air=.047*Math.sin(Math.PI*progress),footY=.545+1.24*Math.sin(step.foot);
  const ankle=v(s*.13,Math.max(.16,footY),.12+(step.swing?0:air));
  // The front of the pelvis rotates from floor-facing to wall-facing.
  const forward=v(0,-up.z,up.y);
  legTo(p,side,ankle,add(forward,v(s*.40,0,0)),Y,Z);
  supportHand(p,side,v(s*.24,step.swing?air:0,1.24*Math.cos(step.hand)+.12+.30*((step.hand+.30)/1.69)**2),v(s*.42,.2,-.56));
 }
 p.apparatus={pads:[{...pad('wall',v(0,1,.05),Y,2,1.3,Z,X,.04),backdrop:true}]};
 p.camera={yaw:72,pitch:12,viewBox:'-77 -28 508 411'};return p;
}
function handRelease(t:number){
 const q=norm(t),drop=smooth(frac(q,.04,.37))*(1-smooth(frac(q,.63,.92))),p=plankPose(.57-(.57-.118186616913)*drop);
 const lift=.055*Math.sin(Math.PI*frac(q,.39,.61))**2;
 for(const[side,s]of SIDES)supportHand(p,side,v(s*.36,lift,.31),v(s*.7,.22,-.8));
 return p;
}
function archer(t:number){
 const q=norm(t),load=cycle((q*2)%1),x=(q<=.50?1:-1)*.236*load;
 const f=forefootFrame(),base=v(0,f.height,-.85),span=1.356;
 const ux=x/span,uy=(.50-.25*load-base.y)/span,up=v(ux,uy,Math.sqrt(1-ux*ux-uy*uy));
 const p=groundPose(add(base,mul(up,span-BODY.torso)),up);p.exactSurfaceContours=true;
 for(const[side,s]of SIDES){
  legTo(p,side,add(base,v(s*BODY.hipHalf,0,0)),v(0,-1,0),f.forward,f.normal);
  supportHand(p,side,v(s*.510,0,.50),v(s,.1,-.30));
 }return p;
}
function upDown(t:number){
 const q=norm(t),left=smooth(frac(q,.05,.265))*(1-smooth(frac(q,.62,.79))),right=smooth(frac(q,.27,.46))*(1-smooth(frac(q,.80,.98)));
 const height=.356+.130*(left+right)+.006*left*right,top=v(0,height,.44),toeZ=-.826;
 const toe=v(0,0,toeZ),span=1.356,radius=Math.hypot(.19,.07),distance=Math.hypot(height,top.z-toeZ);
 const dir=v(0,height/distance,(top.z-toeZ)/distance);
 const cosine=(radius**2+distance**2-span**2)/(2*radius*distance);
 const ankle=add(toe,mul(add(mul(dir,cosine),mul(v(0,dir.z,-dir.y),Math.sqrt(1-cosine**2))),radius));
 const up=unit(sub(top,ankle)),p=groundPose(sub(top,mul(up,BODY.torso)),up);
 const shoe=forefootFrame(Math.atan2(-ankle.y,toeZ-ankle.z)+Math.atan2(.07,.19));
 p.exactSurfaceContours=true;p.camera={yaw:66,pitch:18,viewBox:'-10 140 370 215'};
 for(const[side,s]of SIDES)legTo(p,side,add(ankle,v(s*BODY.hipHalf,0,0)),v(0,-1,0),shoe.forward,shoe.normal);
 const center=mid(p,'Shoulder'),tilt=Math.asin(.260*(right-left)/.4),across=v(Math.cos(tilt),Math.sin(tilt),0);
 for(const[side,s]of SIDES)p.joints[`${side}Shoulder`]=add(center,mul(across,s*BODY.shoulderHalf));
 for(const[side,s]of SIDES){
  const f=side==='left'?left:right,sh=p.joints[`${side}Shoulder`];
  const forearmElbow=v(s*.20,.06656,.44+Math.sqrt(BODY.upperArm**2-(.356-.06656)**2));
  const forearmHand=v(s*.20,0,forearmElbow.z+Math.sqrt(BODY.forearm**2-(.06656-.038)**2)+.05);
  const at=blend(forearmHand,v(s*.25,0,.50),f);at.y+=.112*Math.sin(Math.PI*f);
  const pole=blend(unit(sub(forearmElbow,sh)),unit(v(s*.70,.04,-.56)),f);
  supportHand(p,side,at,pole);

 }
 return p;
}
function reachThrough(t:number){
 const p=sidePlankStudy.pose(0),a=cycle(t),j=p.joints,axis=unit(sub(mid(p,'Shoulder'),mid(p,'Hip'))),pivot=j.leftShoulder;
 for(const k of ['rightShoulder','head','neck'] as const)j[k]=add(pivot,rotateAbout(sub(j[k],pivot),axis,-.68*a));
 const sh=j.rightShoulder;
 const start=add(sh,v(0,.567,.03)),finish=add(pivot,v(.17,-.195,-.17)),around=add(sh,v(.52,-.18,-.085));
 const target=a<.5?blend(start,around,smooth(2*a)):blend(around,finish,smooth(2*a-1));
 supportHand(p,'right',target,v(.65,.02,.72),v(0,0,-1),X);
 return p;
}
function plankWalk(t:number){
 const q=norm(t),out=q<.5?q*2:2-2*q,p=plankPose(.514),a=smooth(frac(out,.13,.37)),b=smooth(frac(out,.64,.87)),width=.23;
 const dx=-.133*smooth(frac(out,0,.13))+.443*smooth(frac(out,.37,.64))-.130*smooth(frac(out,.87,1));
 const shoe=forefootFrame();
 const offsets=SIDES.map(([side,s])=>{
  const f=s<0?a:b,hip=p.joints[`${side}Hip`];
  return (hip.x+dx-s*.15-.18*f)**2+(hip.y-shoe.height-.055*Math.sin(Math.PI*f))**2;
 });
 const farthest=(offsets[0]+offsets[1]+Math.hypot(offsets[0]-offsets[1],.010))/2;
 const dz=-.77+Math.sqrt(.867**2-farthest)-p.joints.leftHip.z;
 p.exactSurfaceContours=true;
 for(const k of ['leftHip','rightHip','leftShoulder','rightShoulder','head','neck'] as const)p.joints[k]=add(p.joints[k],v(dx,0,dz));
 for(const[side,s]of SIDES){
  const h=s>0?a:b,f=s<0?a:b,shoe=forefootFrame();
  legTo(p,side,v(s*.15+.18*f,shoe.height+.055*Math.sin(Math.PI*f),-.77),v(s*.15,-1,.16),shoe.forward,shoe.normal);
  supportHand(p,side,v(s*width+.18*h,.055*Math.sin(Math.PI*h),.52),v(s*.65,.13,-.49));
 }
 return p;
}
type Row=[string,string,string,string,string,(t:number)=>StudyPose,[string,string],[string,string]];
const rows:Row[]=[
 ['eccentric-pull-up','Box-assisted Eccentric Pull-up','上箱起位离心引体','右脚借台到达杠上起位，移开支撑脚缓慢下放，再借台回到高位。','Step up to the top, remove the foot and lower slowly before using the step to reset.',negative,['借台到高位','Set up at the top'],['离台慢降','Lower without assistance']],
 ['single-leg-three-way-reach','Single-leg Three-way Reach','单腿三向触地','左脚固定，右脚依次向前、侧、后方点地，每次先回到中央。','Keep the left foot planted and reach the free foot forward, sideways and behind in sequence.',threeWay,['单腿准备','Balance on the lead foot'],['向外探脚','Reach out']],
 ['sliding-lateral-lunge','Sliding Lateral Lunge','滑盘侧弓步','左脚压住滑盘向外滑出，右膝屈曲承重，再将滑盘拉回。','Slide the left foot sideways while loading the right leg, then pull the disc back.',slider,['双脚站稳','Set the feet'],['滑出侧弓步','Slide into a lateral lunge']],
 ['forearm-body-saw','Forearm Body Saw','前臂平板锯式前后移','前臂固定在地面，双脚借滑盘使身体成一直线向后移动，再拉回。','Keep the forearms planted and use the foot sliders to move the straight body back and forward.',bodySaw,['前臂支撑','Rest on the forearms'],['整身后移','Slide the body back']],
 ['wall-walk','Wall Walk','俯撑爬墙倒立','脚靠墙，从俯撑开始，交替向上移动双脚，同时双手向墙靠近。','Start in plank with the feet at the wall. Walk the feet up and the hands toward the wall.',wallWalk,['低位俯撑','Begin in plank'],['靠墙倒立','Reach the inverted position']],
 ['hand-release-push-up','Hand-release Push-up','离手俯卧撑','下降使胸部接地，短暂抬起双掌，再落掌把身体推起。','Lower the chest to the floor, briefly lift both hands, replace them and press up.',handRelease,['高平板','Start in plank'],['底部抬掌','Lift the hands at the bottom']],
 ['archer-push-up','Archer Push-up','弓箭式俯卧撑','保持宽距支撑，向一侧屈肘，另一臂伸长，返回中间再换侧。','Shift toward one bent elbow while the opposite arm stays long, then return and switch.',archer,['宽距准备','Set the wide hands'],['侧移屈肘','Shift into the bent arm']],
 ['plank-up-down','Plank Up-down','平板支撑交替上撑','从前臂支撑开始，先后以左掌、右掌撑起，再逐臂下降。','Press up from forearm plank one hand at a time and lower back to the forearms.',upDown,['前臂着地','Set the forearms'],['双掌支撑','Press up onto the hands']],
 ['side-plank-reach-through','Side Plank Reach-through','侧平板穿手转体','左前臂支撑，右臂向上伸展，再随胸廓转动从身体下方穿过。','Support on the left forearm and thread the top arm under the rib cage before opening back up.',reachThrough,['上臂向上','Open upward'],['穿臂转体','Thread the arm through']],
 ['lateral-plank-walk','Lateral Plank Walk','高平板侧向手脚行走','高平板交替移动对侧手脚，向右横移后沿原路返回。','Stay in high plank, step the opposite hand and foot sideways, and reverse the steps.',plankWalk,['双掌支撑','Begin in high plank'],['向右横移','Step to the right']]
];
export const floorProgressions500=rows.map(([id,en,zh,guide,english,pose,start,peak])=>repetition('bodyweight',id,en,zh,guide,english,id==='lateral-plank-walk'?7.6:5.4,pose,start,peak,
 id==='eccentric-pull-up'?[[0,'借台准备','Set up on the step'],[.14,'撤去支撑脚','Remove the foot'],[.43,'缓慢下放','Lower slowly'],[.71,'下放到底','Finish lowering'],[.94,'借台复位','Reset on the step']]:
 id==='single-leg-three-way-reach'?[[0,'准备','Set up'],[1/6,'前方点地','Tap forward'],[.5,'侧方点地','Tap sideways'],[5/6,'后方点地','Tap behind']]:
 id==='plank-up-down'?[[0,'前臂着地','Rest on the forearms'],[.27,'左掌撑起','Plant the left palm'],[.50,'双掌支撑','Support on both hands'],[.80,'逐臂下降','Lower one arm at a time']]:
 id==='archer-push-up'?[[0,'宽距支撑','Set the wide hands'],[.22,'屈右肘','Bend the right elbow'],[.5,'回到中央','Return to center'],[.72,'屈左肘','Bend the left elbow']]:undefined));
