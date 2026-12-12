import { add, mul, sub, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { arm, SIDES, study, X, Y, Z } from './expansion-common.js';
import { pad } from './machine-common.js';
import { frame, hermite, jumpPose, norm, smooth, turn } from './plyometric-common.js';
import { foot } from './bodyweight-common.js';

const radius=.11,flight=.26,speed=3,vy=9.81*flight/2;
function thrownBall(p:number,rotation:boolean):StudyPose {
 const duration=rotation?1.6:1.2,t=norm(p)*duration,startTime=.12,pushTime=rotation?.40:.18,releaseTime=startTime+pushTime,catchTime=releaseTime+flight,endTime=catchTime+pushTime,height=rotation?1.17:1.23,origin=v(0,height,.33),release=v(0,height,.60);let ball:Vec3,hand:Vec3,amount=0;
 if(t<startTime){ball=origin;hand=ball;}
 else if(t<releaseTime){const q=(t-startTime)/pushTime;ball=v(0,hermite(height,height,0,vy,q,pushTime),hermite(.33,.60,0,speed,q,pushTime));hand=ball;amount=smooth(q);}
 else if(t<catchTime){const seconds=t-releaseTime,along=seconds<=flight/2?speed*seconds:speed*(flight-seconds);ball=add(release,v(0,vy*seconds-9.81*seconds*seconds/2,along));const easing=.035,over=.045;let travel=over,lift=vy*easing/2;if(seconds<easing){travel=hermite(0,over,speed,0,seconds/easing,easing);lift=hermite(0,vy*easing/2,vy,0,seconds/easing,easing);}else if(seconds>flight-easing){travel=hermite(over,0,0,-speed,(seconds-flight+easing)/easing,easing);lift=hermite(vy*easing/2,0,0,-vy,(seconds-flight+easing)/easing,easing);}hand=add(release,v(0,lift,travel));amount=1;}
 else if(t<endTime){const q=(t-catchTime)/pushTime;ball=v(0,hermite(height,height,-vy,0,q,pushTime),hermite(.60,.33,-speed,0,q,pushTime));hand=ball;amount=1-smooth(q);}
 else {ball=origin;hand=ball;}
 const heading=rotation?-.55+1.10*amount:0,hip=v(0,rotation?.88:.91,0),flats:[Vec3,Vec3]=[v(-.23,.07,0),v(.23,.07,0)],pitch=rotation?-.80*amount*(1-amount):0,forward=turn(v(0,Math.sin(pitch),Math.cos(pitch)),heading),normal=turn(v(0,Math.cos(pitch),-Math.sin(pitch)),heading),feet=flats.map(flat=>sub(add(flat,v(0,-.07,.19)),add(mul(forward,.19),mul(normal,-.07)))) as [Vec3,Vec3],pose=jumpPose({...frame(hip,feet,.10),heading,footHeadings:[heading,heading],pitches:[pitch,pitch]});
 const across=turn(X,heading),front=turn(Z,heading);hand=turn(hand,heading);ball=turn(ball,heading);
 for(const[i,[side,s]]of SIDES.entries()){foot(pose,side,feet[i],forward,normal);const outward=mul(across,s),center=add(hand,mul(outward,radius+.014)),wrist=add(add(center,mul(front,-.05)),mul(outward,.024));arm(pose.joints,side,wrist,turn(v(s,-.25,.1),heading));(pose.handContacts??={})[side]={center,normal:outward,forward:front};}
 pose.balls=[{id:rotation?'rotation-ball':'chest-pass-ball',center:ball,radius,rotation:0}];const wallAngle=rotation?.55:0;pose.apparatus={pads:[{...pad('rebound-wall',turn(v(0,1.10,1.10),wallAngle),Y,2.2,1.15,turn(mul(Z,-1),wallAngle),turn(X,wallAngle),.035),backdrop:true}]};pose.camera={yaw:rotation?-25:66,pitch:12,viewBox:'-85 -30 550 405'};return pose;
}
export const medicineBallChestPassStudy=study('medicine-ball-chest-pass','Medicine Ball Chest Pass','药球胸前传球','从胸前双手快速推球向墙，球离手后独立飞行、撞墙反弹，再双手接回缓冲。',p=>thrownBall(p,false),[{phase:0,label:'胸前持球'},{phase:.25,label:'伸臂释放'},{phase:.3583333333,label:'球撞墙反弹'},{phase:.4666666667,label:'双手接球缓冲'}],1200);
export const medicineBallRotationalThrowStudy=study('medicine-ball-rotational-throw','Medicine Ball Rotational Throw','药球旋转侧抛','持球转向侧墙，骨盆与胸廓一起转动、双脚以前掌配合转动；抛球后接住反弹球并转回。',p=>thrownBall(p,true),[{phase:0,label:'转向一侧持球'},{phase:.325,label:'转体并向侧墙释放'},{phase:.40625,label:'球撞侧墙反弹'},{phase:.4875,label:'接球后转回'}],1600);
export const ballConditioningStudies=[medicineBallChestPassStudy,medicineBallRotationalThrowStudy] as const;
