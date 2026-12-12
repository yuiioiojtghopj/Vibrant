import {add,blend,BODY,cross,mul,unit,v} from './rig.js';
import {cycle,neutralPairWeights,SIDES,X,Y,Z} from './expansion-common.js';
import {legTo} from './bodyweight-common.js';
import {singleArmDumbbellBenchPressStudy} from './gym-strength-push360.js';
import {conventionalDeadliftStudy} from './deadlifts.js';
import {raiseArm} from './accessory-upper.js';
import {chestSupportedDumbbellRowStudy} from './priority-gym.js';
import {dumbbellWristCurlStudy} from './accessory-arms.js';
import {rod,roller} from './machine-common.js';
import {grasp,dbAt,mid,repetition,trackKnee} from './strength500-tools.js';
import {stance500} from './power-ball500.js';
import {frac,norm,smooth} from './plyometric-common.js';

function squeezePress(t:number){
 const a=cycle(t),p=singleArmDumbbellBenchPressStudy.pose(0),sh=mid(p,'Shoulder');
 delete p.dumbbells;delete p.handholds;delete p.handContacts;
 for(const [side,s]of SIDES){
  const center=v(s*.072,sh.y+.225+.38*a,sh.z+.115*(1-a));
  dbAt(p,side,center,Z,v(s*.50,-.40,.67),.072);
  Object.assign(p.handholds![side]!,{grip:"neutral",palmNormal:v(-s,0,0),thumb:mul(Z,-1)});
 }
 return p;
}
function dragCurl(t:number){
 const a=cycle(t),p=stance500(.915,0,.015);
 for(const [side,s]of SIDES){
  const sh=p.joints[`${side}Shoulder`],upper=unit(v(s*.13,-1,-.65*a));
  const elbow=add(sh,mul(upper,BODY.upperArm)),angle=-1.02+1.02*a;
  const reach=v(0,Math.sin(angle),Math.cos(angle));
  p.joints[`${side}Elbow`]=elbow;p.joints[`${side}Wrist`]=add(elbow,mul(reach,BODY.forearm));
  (p.handholds??={})[side]={center:add(elbow,mul(reach,BODY.forearm+.05)),axis:X,grip:"neutral",palmNormal:unit(cross(reach,X)),thumb:mul(X,s)};
 }
 const c=p.handholds!.right!.center;p.bar={center:v(0,c.y,c.z),halfLength:.77,plateRadius:.125,support:'hands',grip:'supinated',depthPolicy:'physical'};return p;
}
function deficit(t:number){
 const q=norm(t),sourcePhase=q<=.44?q*.46/.44:.46+(q-.44)*.54/.56;
 const p=conventionalDeadliftStudy.pose(sourcePhase),a=(p.bar!.center.y-.225)/(.854-.225),rise=.055;
 const c=v(0,p.bar!.center.y+.01466*a,.165),sh=mid(p,'Shoulder');
 const shoulderY=c.y+Math.sqrt(.638**2-(.29-.20)**2-(sh.z-c.z)**2);
 for(const k of Object.keys(p.joints) as (keyof typeof p.joints)[])p.joints[k]=add(p.joints[k],v(0,shoulderY-sh.y,0));
 for(const [side,sign]of SIDES){
  legTo(p,side,v(sign*.145,.07+rise,0),v(sign*.15,0,1));
  grasp(p,side,add(c,v(sign*.29,0,0)),X,v(sign*.3,0,-1));
 }
 p.exactFeetContours=true;
 p.bar!.center=c;p.boxes=[{id:'platform',center:v(0,0,.07),width:.62,depth:.49,height:rise}];
 delete p.groundContacts;return p;
}
function lateralStep(t:number){
 const q=norm(t),up=q<.56?q/.56:(1-q)/.44;
 const ease=(u:number)=>u*u*u*(10+u*(-15+6*u));
 const lead=frac(up,.075,.295),trail=frac(up,.70,.965),rise=ease(trail);
 const ankle=(x0:number,x1:number,f:number)=>{
  const across=ease(frac(f,.34,.96)),height=.295*ease(frac(f,0,.43))-.055*ease(frac(f,.70,1));
  return v(x0+(x1-x0)*across,.07+height,0);
 };
 const left=ankle(-.275,.05,trail),right=ankle(-.12,.21,lead);
 const transfer=ease(frac(up,.295,.70)),x=-.30+.539*transfer;
 const y=.88-.10*ease(frac(up,0,.075))-.04*transfer+.385*rise;
 const p=stance500(y-.24*rise,-.02,.10,[v(-.16,.07,0),v(.16,.07,0)]);
 for(const k of Object.keys(p.joints) as (keyof typeof p.joints)[])p.joints[k]=add(p.joints[k],v(x,.24*rise,0));
 legTo(p,'left',left,v(-.19,0,1));legTo(p,'right',right,v(.19,0,1));trackKnee(p,'right');
 p.boxes=[{id:'step',center:v(.25,0,.055),width:.57,depth:.48,height:.24}];
 for(const [side,s]of SIDES){const sh=p.joints[`${side}Shoulder`];dbAt(p,side,add(sh,v(s*.11,-.61,0)),Z,v(s*.45,-.8,-.24),.072);Object.assign(p.handholds![side]!,{grip:"neutral",palmNormal:v(-s,0,0),thumb:Z});}
 p.camera={yaw:24,pitch:11,viewBox:'-48 -33 440 396'};return p;
}
function inclineShoulder(t:number,shrug:boolean){
 const a=cycle(t),p=chestSupportedDumbbellRowStudy.pose(0);
 delete p.dumbbells;delete p.handholds;
 // The chest stays on the incline. In the shrug only the scapulae retract.
 if(shrug)p.torsoShoulders=mid(p,'Shoulder');
 for(const [side,s]of SIDES){
  if(shrug){const key=`${side}Shoulder` as const;
   p.joints[key]=add(p.joints[key],v(-s*.014*a,.036*a,-.043*a));
   raiseArm(p,side,v(s*.15,-1,-.03),v(s*.06,-1,.012));
  }else{
   raiseArm(p,side,blend(v(s*.18,-1,.04),v(s*.8,-.32,-.31),a),blend(v(s*.22,-.35,.90),v(s*.23,.60,.74),a));
  }
 }
 return neutralPairWeights(p);
}
function lever(t:number){
 const p=dumbbellWristCurlStudy.pose(0),w=p.joints.rightWrist,angle=-1.17+2.34*cycle(t),axis=v(Math.sin(angle),Math.cos(angle),0),center=add(w,mul(Z,.055));
 p.handholds!.right={center,axis,palmNormal:unit(cross(axis,Z)),thumb:axis};
 delete p.dumbbells;
 p.apparatus!.rods=[...p.apparatus!.rods!,rod('lever',add(center,mul(axis,-.064)),add(center,mul(axis,.28)),.014)];
 p.apparatus!.rollers=[...p.apparatus!.rollers??[],roller('end-weight',add(center,mul(axis,.245)),.052,.061,axis)];
 return p;
}
function wristRoller(t:number){
 const q=norm(t),step=(q<=.5?2*q:2-2*q)*8,index=Math.floor(step),fraction=smooth(step-index);
 const p=stance500(.90,0,.03),center=v(0,1.22,.52),turn=.96,spin=(index+fraction)*turn;
 const spoolRadius=.064,free=.87-spoolRadius*spin,endY=center.y-free;
 for(const[side,s]of SIDES){
  const at=add(center,v(s*.14,0,0));grasp(p,side,at,X,v(s*.33,-.8,-.3));
  const driving=(index%2===0)===(s===1),angle=turn*((driving?fraction:1-fraction)-.5);
  p.handholds![side]!.palmNormal=v(0,-Math.cos(angle),Math.sin(angle));
 }
 const ropeX=.040*Math.sin(spin/7),top=v(ropeX,center.y,center.z-spoolRadius),bottom=v(ropeX,endY,top.z);
 p.apparatus={rods:[rod('axle',add(center,mul(X,-.20)),add(center,mul(X,.20)),.019),
 rod('spool-marker',add(center,v(-.030,spoolRadius*Math.cos(spin),spoolRadius*Math.sin(spin))),add(center,v(.030,spoolRadius*Math.cos(spin),spoolRadius*Math.sin(spin))),.004)],
 rollers:[roller('spool',center,.096,spoolRadius,X),roller('weight',add(bottom,v(0,-.041,0)),.082,.092,Y)],cables:[{id:'rope',a:top,b:bottom}]};
 p.camera={yaw:31,pitch:12,viewBox:'-30 -23 423 390'};return p;
}
export const gymFinish500=[
 repetition('dumbbell','dumbbell-squeeze-press','Dumbbell Squeeze Press','哑铃挤压卧推','在平凳上令两只哑铃的内侧片相贴，一起推高，再沿胸前缓慢下降。','Keep the inside edges of both dumbbells together as you press and lower them over the chest.',3.8,squeezePress,['胸前相贴','Touch at the chest'],['两铃一起推高','Press both dumbbells together']),
 repetition('barbell','barbell-drag-curl','Barbell Drag Curl','杠铃拖拉弯举','掌心向前握杠，屈肘时让双肘向后移，使杠贴近身前上升。','Use an underhand grip. Draw the elbows back as the bar travels up close to the torso.',3.6,dragCurl,['髋前持杠','Hold at the hips'],['肘后移提杠','Draw the elbows back']),
 repetition('barbell','deficit-deadlift','Deficit Deadlift','垫高硬拉','站在低台上从地面起杠，伸膝伸髋站直，再把杠片放回地面。','Stand on a low platform, lift the bar from the ground and return the plates to the floor.',4.4,deficit,['台上起杠','Set up on the platform'],['站直','Stand tall']),
 repetition('dumbbell','dumbbell-lateral-step-up','Dumbbell Lateral Step-up','哑铃侧向上台阶','双手持铃侧对台阶，右脚先踏上并伸腿带动身体上台，再逐脚向左侧下台。','With a dumbbell in each hand, step sideways onto the box with the right leg and descend in reverse order.',10.5,lateralStep,['站在台侧','Stand beside the step'],['右腿蹬台','Drive through the lead foot'],[[0,'站在台侧','Start beside the step'],[.17,'右脚上台','Plant the right foot'],[.45,'蹬台站起','Drive up'],[.56,'双脚站稳','Stand on the step'],[.81,'侧向下台','Step down sideways']]),
 repetition('dumbbell','prone-incline-w-raise','Prone Incline W Raise','上斜俯卧W提拉','胸部保持靠垫，屈肘向两侧抬臂和外旋，使两臂呈 W 形，再控制放低。','Keep the chest on the incline. Lift the bent arms outward and rotate into a W.',4,t=>inclineShoulder(t,false),['向下悬臂','Set the arms low'],['外旋成W形','Rotate into a W']),
 repetition('accessory','lever-forearm-pronation-supination','Lever Forearm Rotation','杠杆式前臂旋前旋后','前臂靠在托垫，以前臂长轴转动手中单侧负重的短杆。','Support the forearm and rotate the one-ended lever around the long axis of the forearm.',3.8,lever,['向一侧旋转','Rotate to one side'],['翻向对侧','Rotate to the other side']),
 repetition('accessory','wrist-roller','Wrist Roller','腕力卷轴','双手轮流卷动横轴，让悬挂重物随收绳上升，再受控放下。','Turn the roller with alternating wrist actions to wind up the hanging weight, then unwind it.',5.6,wristRoller,['重物在低位','Start with the weight low'],['收绳提重','Wind up the weight'],[[0,'展开悬绳','Start unwound'],[.25,'轮流卷轴','Alternate the wrists'],[.50,'重物到达高位','Raise the weight'],[.75,'受控放绳','Unwind under control']]),
 repetition('dumbbell','chest-supported-kelso-shrug','Chest-supported Kelso Shrug','胸托肩胛后缩耸肩','胸部持续贴垫，保持双臂近直，以肩胛后缩将哑铃短距离提起。','Support the chest and keep the arms long. Retract the shoulder blades to lift the dumbbells a short distance.',3.4,t=>inclineShoulder(t,true),['肩胛前伸','Let the shoulder blades spread'],['肩胛后缩','Retract the shoulder blades'])
];
