import { add, bendJoint, BODY, length, mul, sub, v } from './rig.js';
import { wind, suspendedStack } from './machine-drive.js';
import type { Vec3 } from './rig.js';
import { arm, body, cycle, SIDES, stages, study, X, Y, Z } from './expansion-common.js';
import { foot, supportHand } from './bodyweight-common.js';
import { grip, pad, rod, roller } from './machine-common.js';
import { applyTorsoCurve, torsoFrameAt } from './torso-curve.js';
import { accessoryGrip, accessoryPose } from './accessory-upper.js';
import { norm, plantedAnkle } from './plyometric-common.js';
import { idleArm } from './cable-common.js';

export const stabilityBallLegCurlStudy=study('stability-ball-leg-curl','Stability-ball Leg Curl','瑞士球腿弯举','肩背和双掌撑地，脚跟压球，保持髋部悬起；屈膝把球滚近，再伸腿滚远。',p=>{
 const a=cycle(p),angle=.37+.43*a,up=v(0,-Math.sin(angle),-Math.cos(angle));
 const pose=accessoryPose(),curve={pelvisUp:up,flexion:.40*a};pose.torsoCurve=curve;
 // Set the shoulder-blade surface on the floor and keep the shoulders over a fixed point.
 const origin=pose.joints.leftHip,back=torsoFrameAt(pose,.96),shoulder=torsoFrameAt(pose,1);
 const hips=v(0,origin.y-back.center.y+.100*back.front.y,-.50+origin.z-shoulder.center.z);
 const radius=.26,heelY=radius+Math.sqrt(radius**2-.10**2),ankleX=.10+.07*.10/radius;
 const ankleY=heelY+.07*(heelY-radius)/radius,knee=add(hips,mul(up,-BODY.thigh));
 const ankleZ=knee.z+Math.sqrt(BODY.shin**2-(knee.y-ankleY)**2-(ankleX-.10)**2);
 const ankles:[Vec3,Vec3]=[v(-ankleX,ankleY,ankleZ),v(ankleX,ankleY,ankleZ)];
 pose.joints=body(hips,up,ankles,Y);applyTorsoCurve(pose,curve);
 const j=pose.joints,shoulders=mul(add(j.leftShoulder,j.rightShoulder),.5),rise=.1151-shoulders.y;j.neck=add(shoulders,v(0,rise,-Math.sqrt(.115**2-rise**2)));j.head=add(j.neck,v(0,-.017,-Math.sqrt(.12**2-.017**2)));
 for(const[i,[side,sign]]of SIDES.entries()){j[`${side}Knee`]=add(j[`${side}Hip`],mul(up,-BODY.thigh));foot(pose,side,ankles[i],Z,v(sign*.10/radius,(heelY-radius)/radius,0));supportHand(pose,side,v(sign*.29,0,-.03),v(sign,.25,.2));}
 const center=v(0,radius,ankleZ-.065);pose.balls=[{id:'stability',center,radius,rotation:-(center.z-.85)/radius}];pose.camera={yaw:108,pitch:20,viewBox:'-45 110 460 250'};return pose;
},stages('脚跟压球、双腿伸远','屈膝把球滚近','髋部保持悬起'),4600);
export const reverseHyperextensionStudy=study('reverse-hyperextension','Reverse Hyperextension','反向挺身','胸腹固定在器械垫上，双手握前柄；双腿从垫后向上抬至躯干延长线，负重摆臂随腿移动。',p=>{
 const a=cycle(p),theta=1.10-1.07*a,leg=v(0,-Math.sin(theta),-Math.cos(theta)),hips=v(0,.98,0),ankles:[Vec3,Vec3]=[add(hips,add(v(-.13,0,0),mul(leg,.868))),add(hips,add(v(.13,0,0),mul(leg,.868)))],pose=accessoryPose(body(hips,Z,ankles,Y)),top=.8544;
 for(const[side,sign]of SIDES){foot(pose,side,pose.joints[`${side}Ankle`],v(0,-Math.cos(theta),Math.sin(theta)),v(0,Math.sin(theta),Math.cos(theta)));accessoryGrip(pose,side,v(sign*.29,.83,.76),Z,v(sign,.6,.2));}
 const pivot=hips,normal=v(0,Math.sin(theta),Math.cos(theta)),end=sub(mul(add(ankles[0],ankles[1]),.5),mul(normal,.105)),load=add(add(pivot,v(.34,0,0)),add(mul(leg,.60),mul(normal,-.05)));pose.apparatus={pads:[pad('hyper-top',v(0,top,.31),Z,.61,.38,Y,X,.08)],rods:[rod('hyper-front-left',v(-.28,.03,.55),v(-.28,top-.08,.55)),rod('hyper-front-right',v(.28,.03,.55),v(.28,top-.08,.55)),rod('hyper-rear-left',v(-.28,.03,.08),v(-.28,top-.08,.08)),rod('hyper-rear-right',v(.28,.03,.08),v(.28,top-.08,.08)),...SIDES.flatMap(([side,s])=>[rod(side+'-hyper-pivot',v(s*.25,pivot.y,pivot.z),v(s*.33,pivot.y,pivot.z)),rod(side+'-hyper-pendulum',add(pivot,v(s*.28,0,0)),add(end,v(s*.28,0,0)))]),rod('hyper-ankle-crossbar',add(end,v(-.28,0,0)),add(end,v(.28,0,0))),...SIDES.flatMap(([side,s])=>[rod(side+'-handle',v(s*.29,.83,.65),v(s*.29,.83,.88)),rod(side+'-handle-brace',v(s*.20,top-.05,.55),v(s*.29,.83,.65))])],cables:SIDES.map(([side,s],i)=>({id:side+'-ankle-strap',a:add(end,v(s*.13,0,0)),b:ankles[i]})),rollers:SIDES.map(([side,s])=>roller(side+'-hyper-pivot-hub',add(pivot,v(s*.28,0,0)),.06,.04))};pose.dumbbells=[{id:'hyper-load',center:load,axis:X,halfLength:.055,plateRadius:.14}];pose.camera={yaw:66,pitch:13,viewBox:'-40 80 455 285'};return pose;
},stages('垫后垂腿','双腿带动摆臂抬起','腿与身体近成线'),4300);
export const beltSquatStudy=study('belt-squat','Belt Squat','腰带深蹲','腰带在髋部连接平台中央负重，双脚固定、双手轻扶架；屈髋屈膝下蹲后站起。',p=>{
 const a=cycle(p),lean=.04+.29*a,up=v(0,Math.cos(lean),Math.sin(lean)),front=v(0,-Math.sin(lean),Math.cos(lean)),hips=v(0,1.045-.45*a,-.15*a),pose=accessoryPose(body(hips,up,[v(-.25,.19,0),v(.25,.19,0)]));
 const beltCenter=add(hips,mul(up,.025)),belt=Array.from({length:17},(_,i)=>add(beltCenter,add(v(.19*Math.cos(i*Math.PI/8),0,0),mul(front,.175*Math.sin(i*Math.PI/8))))),attachment=add(beltCenter,mul(front,.175));pose.boxes=SIDES.map(([side,s])=>({id:side+'-platform',center:v(s*.25,0,.03),width:.32,depth:.65,height:.12}));
 // The first drum turns the chain down the open channel between the
 // platforms. Only after clearing their rear edges can the line turn right.
 const floor=v(0,.118,.125),corner=v(.05,.068,-.44),lower=v(.85,.118,-.49),upper=v(.90,1.52,-.41);
 const offset=sub(attachment,floor),angle=Math.atan2(offset.z,offset.y)-Math.asin(.05/length(offset));
 const rim=(q:number)=>add(floor,v(0,-.05*Math.sin(angle+q),.05*Math.cos(angle+q)));
 const cables=[{id:'belt-chain',a:attachment,b:rim(0)}];
 const under=wind(cables,'central-wrap',rim,Math.PI/2-angle,32);
 const pulled=cables.reduce((sum,c)=>sum+length(sub(c.a,c.b)),0);
 const stack=suspendedStack(.90,-.33,pulled-.43,1.36);
 cables.push({id:'floor-pulley-cable',a:under,b:add(corner,mul(X,-.05))});
 const across=wind(cables,'elbow',q=>add(corner,v(-.05*Math.cos(q),0,-.05*Math.sin(q))),Math.PI/2,16);
 cables.push({id:'rear-cable',a:across,b:add(lower,mul(Y,-.05))});
 const rise=wind(cables,'return',q=>add(lower,v(.05*Math.sin(q),-.05*Math.cos(q),0)),Math.PI/2,16);
 cables.push({id:'tower-rise',a:rise,b:add(upper,mul(Z,-.08))});
 const down=wind(cables,'tower-over',q=>add(upper,v(0,.08*Math.sin(q),-.08*Math.cos(q))),Math.PI,32);
 cables.push({id:'stack-connection',a:down,b:stack.eye});
 const rollers=[roller('central-pulley',floor,.04,.05),roller('corner-guide',corner,.03,.05,Y),
  roller('tower-bottom',lower,.035,.05,Z),roller('tower-top-pulley',upper,.045,.08)];
 const rods=[...stack.rods,rod('floor-bearing',floor,add(floor,mul(X,.09)),.01),
  rod('corner-bearing',corner,v(.05,.012,-.44),.012),
  rod('corner-foot',v(.05,.012,-.51),v(.05,.012,-.37),.012)];
 for(const wheel of rollers.slice(2)){
  const mount=add(wheel.center,mul(wheel.axis,wheel.axis===X?.17:.065));
  rods.push(rod(wheel.id+'-shaft',wheel.center,mount,.011),
   rod(wheel.id+'-support',mount,v(mount.x,.025,mount.z),.012),
   rod(wheel.id+'-foot',v(mount.x,.025,mount.z),v(.90,.025,-.33),.012));
 }
 pose.apparatus={rods,pads:stack.pads,cables:[...belt.slice(1).map((b,i)=>({id:'hip-belt-'+i,a:belt[i],b})),...cables],rollers};
 for(const[side,s]of SIDES){const center=v(s*.47,1.17,.20);grip(pose,side,center,X,v(s,-.4,.2));pose.apparatus.rods=[...pose.apparatus.rods!,rod(side+'-base',v(s*.41,.018,.20),v(s*.58,.018,.20)),rod(side+'-support',v(s*.54,.03,.20),v(s*.54,1.17,.20)),rod(side+'-handle',v(s*.39,1.17,.20),v(s*.54,1.17,.20),.014)];}pose.camera={yaw:40,pitch:12,viewBox:'-65 -20 475 390'};return pose;
},stages('髋部腰带承重','屈髋屈膝下蹲','下蹲后蹬地站起'),4300);
export const cossackSquatStudy=study('cossack-squat','Cossack Squat','哥萨克深蹲','固定宽站距，两侧交替深蹲；承重脚全掌稳定，另一腿伸直并以脚跟支撑、脚尖抬起。',p=>{
 const q=norm(p),s=q<.5?1:-1,a=Math.sin(q*2*Math.PI)**2,hips=v(s*.278*a,.72,-.08*a),lean=.12+.26*a,ankles:[Vec3,Vec3]=[v(-.64,.07,0),v(.64,.07,0)],pose=accessoryPose();
 for(const[i,[side,sign]]of SIDES.entries()){const pitch=sign===s?0:.65*a,forward=v(0,Math.sin(pitch),Math.cos(pitch)),normal=v(0,Math.cos(pitch),-Math.sin(pitch));ankles[i]=add(v(sign*.64,0,-.065),add(mul(forward,.065),mul(normal,.07)));foot(pose,side,ankles[i],forward,normal);}
 const heel=ankles[s===1?0:1],reach=.868;
 hips.y=heel.y+Math.sqrt(reach**2-(hips.x-s*.10-heel.x)**2-(hips.z-heel.z)**2);
 pose.joints=body(hips,v(0,Math.cos(lean),Math.sin(lean)),ankles);
 for(const[i,[side,sign]]of SIDES.entries()){
   const hip=pose.joints[`${side}Hip`], ankle=ankles[i], offset=hip.x-ankle.x;
   const track=sign===s?Math.min(1,a*1.8):0;
   const lateral=offset*(1-track*track*(3-2*track))*BODY.shin/(BODY.thigh+BODY.shin);
   pose.joints[`${side}Knee`]=bendJoint({...hip,x:ankle.x+lateral},{...ankle,x:ankle.x+lateral},
     Math.sqrt(BODY.thigh**2-(offset-lateral)**2),Math.sqrt(BODY.shin**2-lateral**2),Z);
   const f=pose.footFrames![side]!;foot(pose,side,ankles[i],f.forward,f.normal);arm(pose.joints,side,add(pose.joints[`${side}Shoulder`],v(-sign*.10,-.20,.40)),v(sign,-1,0));}pose.camera={yaw:18,pitch:12,viewBox:'-35 40 430 320'};return pose;
},[{phase:0,label:'宽站距准备'},{phase:.25,label:'右腿深蹲、左脚尖抬起'},{phase:.5,label:'回到中间'},{phase:.75,label:'左腿深蹲、右脚尖抬起'}],6200);
export const singleLegCalfRaiseStudy=study('single-leg-calf-raise','Single-leg Calf Raise','单腿提踵','左脚前掌固定，一手扶架，另一脚屈膝悬空；通过脚踝伸展抬起脚跟，再缓慢降下。',p=>{
 const a=cycle(p),pitch=-.62*a,ankle=plantedAnkle(v(-.10,.07,0),pitch),hips=v(0,.925+ankle.y-.07,0),rightAnkle=add(hips,v(.12,-.48,-.20)),pose=accessoryPose(body(hips,Y,[ankle,rightAnkle]));foot(pose,'left',ankle,v(0,Math.sin(pitch),Math.cos(pitch)),v(0,Math.cos(pitch),-Math.sin(pitch)));foot(pose,'right',rightAnkle,Z,Y);const center=v(-.53,1.25,.17);accessoryGrip(pose,'left',center,Y,v(-1,-.3,.1));idleArm(pose,'right');pose.apparatus={rods:[rod('support-post',v(-.53,.025,.17),v(-.53,1.50,.17)),rod('support-base',v(-.73,.025,.17),v(-.33,.025,.17))]};pose.camera={yaw:50,pitch:10,viewBox:'-25 -15 420 380'};return pose;
},stages('单腿脚跟落下','前掌固定抬跟','脚跟最高点'),3600);
export const lowerEquipmentStudies=[stabilityBallLegCurlStudy,reverseHyperextensionStudy,beltSquatStudy,cossackSquatStudy,singleLegCalfRaiseStudy] as const;
