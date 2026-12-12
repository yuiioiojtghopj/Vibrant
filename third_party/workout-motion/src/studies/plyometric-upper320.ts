import { add, mul, v } from './rig.js';
import { study } from './expansion-common.js';
import { floorBody, forefootFrame, legTo, supportHand } from './bodyweight-common.js';
import { frac, hermite, norm, smooth } from './plyometric-common.js';

/** The feet stay on their forefeet; the palms release only during the short push flight. */
export const plyometricPushUpStudy=study('plyometric-push-up','Plyometric Push-up','腾空俯卧撑','前掌支撑，屈肘下放后快速推地；双掌短暂离地，再回到原位接地缓冲，躯干保持延长。',phase=>{
 const t=norm(phase)*1.35,airStart=.51,airEnd=.79;let shoulder=.57,lift=0;
 if(t<.08)shoulder=.57;
 else if(t<.36)shoulder=.57-.23*smooth(frac(t,.08,.36));
 else if(t<airStart)shoulder=hermite(.34,.57,0,1.2,frac(t,.36,airStart),.15);
 else if(t<airEnd){const dt=t-airStart,q=dt/.28;shoulder=.57+1.2*dt-1.2/.28*dt*dt;lift=.095*Math.sin(Math.PI*q)**2;}
 else if(t<.95)shoulder=hermite(.57,.34,-1.2,0,frac(t,airEnd,.95),.16);
 else shoulder=.34+.23*smooth(frac(t,.95,1.27));
 const shoe=forefootFrame(),rise=(shoulder-shoe.height)/1.358,up=v(0,rise,Math.sqrt(1-rise*rise)),pose=floorBody(add(v(0,shoe.height,-.85),mul(up,.868)),up);
 for(const [side,sign]of [['left',-1],['right',1]] as const)legTo(pose,side,v(sign*.10,shoe.height,-.85),v(0,-1,0),shoe.forward,shoe.normal);pose.exactSurfaceContours=true;pose.surfaceFeet=true;pose.shorts={hipFlexion:true,anchoredWaist:true,continuousYoke:true};pose.localOcclusion={hips:true,elbows:true};
 for(const [side,sign]of [['left',-1],['right',1]] as const)supportHand(pose,side,v(sign*.27,lift,.52),v(sign*.8,.15,-.6));
 pose.camera={yaw:64,pitch:20,viewBox:'-15 120 395 245'};return pose;
},[{phase:0,label:'高位支撑'},{phase:.36/1.35,label:'屈肘蓄力'},{phase:.51/1.35,label:'快速推地'},{phase:.65/1.35,label:'双掌腾空'},{phase:.79/1.35,label:'双掌接地'},{phase:.95/1.35,label:'屈肘缓冲'}],1350);
export const upperPlyometric320Studies=[plyometricPushUpStudy] as const;
