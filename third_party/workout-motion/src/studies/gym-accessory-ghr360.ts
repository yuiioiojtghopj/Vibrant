import { add, blend, BODY, cross, mul, sub, unit, v } from './rig.js';
import type { StudyPose, Vec3 } from './rig.js';
import { body, SIDES, study, X, Y, Z } from './expansion-common.js';
import { accessoryPose, raiseArm } from './accessory-upper.js';
import { foot } from './bodyweight-common.js';
import { openHand } from './mobility-common.js';
import { pad, rod, roller } from './machine-common.js';
import { garmentGeometry, garmentRingPoints } from './shorts.js';
import { cleanChannel } from './clean.js';
import { norm } from './plyometric-common.js';

const ghrKnee=cleanChannel([[0,0],[.30,1],[.70,1],[1,0]]),ghrHip=cleanChannel([[0,0],[.30,0],[.47,1],[.53,1],[.70,0],[1,0]]),supportCenter=v(0,.67,.10),ankleMiddle=v(0,1.025,-.510);
function ghrBody(theta:number,flex:number,shin:number):StudyPose {
 const knee=add(ankleMiddle,v(0,BODY.shin*Math.sin(shin),BODY.shin*Math.cos(shin))),hips=add(knee,v(0,BODY.thigh*Math.cos(theta),BODY.thigh*Math.sin(theta))),up=v(0,Math.cos(theta+flex),Math.sin(theta+flex)),p=accessoryPose(body(hips,up,[add(ankleMiddle,v(-.10,0,0)),add(ankleMiddle,v(.10,0,0))]));
 for(const[side,sign]of SIDES){p.joints[`${side}Knee`]=add(knee,v(sign*.10,0,0));foot(p,side,p.joints[`${side}Ankle`],mul(Y,-1),Z);}
 return p;
}
function segmentRadius(a:Vec3,b:Vec3){const d=sub(b,a),q=sub(a,supportCenter),t=Math.max(0,Math.min(1,-(q.y*d.y+q.z*d.z)/(d.y*d.y+d.z*d.z||1)));return Math.hypot(q.y+t*d.y,q.z+t*d.z);}
/** Match the final rounded H2 leg meridian and the finite cloth surface to a fixed roller. */
function ghrSupportDistance(p:StudyPose){
 const h=p.joints.rightHip,k=p.joints.rightKnee,a=p.joints.rightAnkle,incoming=blend(h,k,.85),outgoing=blend(k,a,.18),rounded=(t:number)=>add(add(mul(incoming,(1-t)**2),mul(k,2*t*(1-t))),mul(outgoing,t*t)),positions=[blend(h,k,.39),blend(h,k,.48),blend(h,k,.58),rounded(.15),rounded(.5),rounded(.85),blend(k,a,.4),blend(k,a,.76),a],radii=[.094,.092,.088,.061,.052,.056,.077,.049,.029],edges=positions.map((q,i)=>{const d=unit(sub(positions[Math.min(i+1,8)],positions[Math.max(i-1,0)])),n=v(0,-d.z,d.y);return[add(q,mul(n,radii[i])),add(q,mul(n,-radii[i]))];});let minimum=Infinity;
 const outline=[...edges.map(e=>e[0]),...edges.map(e=>e[1]).reverse()];
 for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%18],before=outline[(i+17)%18],after=outline[(i+2)%18],c1=add(a,mul(sub(b,before),.88/6)),c2=sub(b,mul(sub(after,a),.88/6));let last=a;
  for(let j=1;j<=24;j++){const t=j/24,q=add(add(mul(a,(1-t)**3),mul(c1,3*t*(1-t)**2)),add(mul(c2,3*t*t*(1-t)),mul(b,t**3)));minimum=Math.min(minimum,segmentRadius(last,q));last=q;}
 }
 const g=garmentGeometry(p);for(const rings of[g.pelvis,...g.legs.map(l=>l.rings)]){const points=rings.map(r=>garmentRingPoints(r,48));for(let i=0;i<points.length;i++)for(let j=0;j<48;j++){minimum=Math.min(minimum,segmentRadius(points[i][j],points[i][(j+1)%48]));if(i)minimum=Math.min(minimum,segmentRadius(points[i-1][j],points[i][j]));}}
 return minimum-.23;
}
const supportCache=new Map<string,number>();
export const gluteHamRaiseStudy=study('glute-ham-raise','Glute-ham Raise','GHD臀腿挺身','双脚抵固定踏板、脚踝由滚垫固定，大腿贴住大圆垫；先伸膝把身体放到水平，再屈髋继续俯身。回程先伸髋恢复直线，再屈膝拉回上方。',phase=>{
 const t=norm(phase),theta=.55+(Math.PI/2-.55)*ghrKnee(t),flex=.75*ghrHip(t),key=`${theta}/${flex}`;let shin=supportCache.get(key);
 if(shin===undefined){let low=-.60,high=.35;for(let i=0;i<28;i++){const mid=(low+high)/2;if(ghrSupportDistance(ghrBody(theta,flex,mid))<.0006)low=mid;else high=mid;}shin=(low+high)/2;if(supportCache.size>=128)supportCache.clear();supportCache.set(key,shin);}
 const p=ghrBody(theta,flex,shin),up=v(0,Math.cos(theta+flex),Math.sin(theta+flex)),front=unit(cross(X,up));
 for(const[side,sign]of SIDES){raiseArm(p,side,add(add(mul(X,sign*.8),mul(up,-1)),mul(front,.25)),add(add(mul(X,-sign*.3),mul(up,.65)),mul(front,.70)));const reach=unit(sub(p.joints[`${side}Wrist`],p.joints[`${side}Elbow`]));openHand(p,side,reach,front);}
 p.apparatus={rollers:[roller('thigh-pad',supportCenter,.48,.23),roller('ankle-top',v(0,1.141,-.486),.46,.065),roller('ankle-bottom',v(0,.8695,-.4705),.46,.0648)],pads:[pad('footplate',v(0,1.015,-.5802),Y,.49,.52,Z,X,.035)],rods:[rod('base',v(0,.03,-.79),v(0,.03,.42),.025),rod('ankle-cross-member',v(-.29,.03,-.470),v(.29,.03,-.470),.025),rod('rear-foot',v(-.52,.03,-.75),v(.52,.03,-.75),.03),rod('front-foot',v(-.52,.03,.38),v(.52,.03,.38),.03),rod('pad-post',v(0,.03,.10),supportCenter,.030),rod('pad-axle',v(-.28,.67,.10),v(.28,.67,.10),.02),rod('footplate-post',v(0,.03,-.72),v(0,1.015,-.6152),.028),...SIDES.flatMap(([side,sign])=>[rod(`${side}-ankle-post`,v(sign*.29,.03,-.470),v(sign*.29,1.141,-.486),.022),rod(`${side}-ankle-top`,v(sign*.29,1.141,-.486),v(sign*.23,1.141,-.486),.018),rod(`${side}-ankle-bottom`,v(sign*.29,.8695,-.48223),v(sign*.23,.8695,-.4705),.018)])]};p.camera={yaw:67,pitch:13,viewBox:'-65 -5 510 395'};return p;
},[{phase:0,label:'屈膝上方、大腿贴圆垫'},{phase:.30,label:'伸膝下放至水平'},{phase:.47,label:'继续屈髋俯身'},{phase:.70,label:'先伸髋回到直线'},{phase:.86,label:'再屈膝返回上方'}],6200);
