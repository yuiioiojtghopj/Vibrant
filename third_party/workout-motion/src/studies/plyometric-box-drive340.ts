import { add, v } from './rig.js';
import type { Vec3 } from './rig.js';
import { study } from './expansion-common.js';
import { absorb, flightVelocity, frac, frame, jumpPose, launch, norm, plant, smooth } from './plyometric-common.js';
import type { JumpFrame } from './plyometric-common.js';
import { contactFlight, openJumpArms } from './plyometric320-common.js';

/** Raised-foot drive, airborne leg exchange, then loading on the opposite side. */
export function boxDrive340Frame(phase:number,lateral=false):JumpFrame {
 const p=norm(phase),half=p<.5?0:1,t=(p*2-half)*.82;
 const feet:[Vec3,Vec3]=lateral?[v(0,.27,0),v(.55,.07,0)]:[v(-.17,.27,.22),v(.17,.07,-.40)];
 const other:[Vec3,Vec3]=lateral?[v(-.55,.07,0),v(0,.27,0)]:[v(-.17,.07,-.40),v(.17,.27,.22)];
 const land=plant(frame(lateral?v(.30,.86,0):v(0,.86,-.08),feet,.12,.3,.85),feet,[-.12,0]);
 const low=frame(lateral?v(.30,.80,-.035):v(0,.80,-.12),feet,.22,.3,.85);
 const take=plant(frame(lateral?v(.12,1.13,0):v(0,1.13,.05),feet,.06,.3,.85),feet,[-.48,0]);
 take.ankles[1]=lateral?v(.25,.63,0):v(.17,.63,.25);
 const next=plant(frame(lateral?v(-.30,.86,0):v(0,.86,-.08),other,.12,.3,.85),other,[0,-.12]);
 const outgoing=flightVelocity(take,next,.36),incoming=add(outgoing,v(0,-9.81*.36,0));if(lateral)incoming.x=-incoming.x;let f:JumpFrame;
 if(t<.16)f=absorb(land,low,t/.16,.16,incoming,feet);
 else if(t<.46){const q=frac(t,.16,.46);f=launch(low,take,q,.30,outgoing,feet);const foot=f.ankles[1];foot.y=.07+.56*smooth(frac(q,0,.65));if(lateral)foot.x=.55-.30*smooth(frac(q,.35,1));else foot.z=-.40+.65*smooth(frac(q,.35,1));}
 else f=contactFlight(take,next,frac(t,.46,.82),.36,.09);
 const swing=.55*Math.cos(2*Math.PI*p);f.arms=[.32-swing,.32+swing];f.elbows=[.85,.85];
 if(half===1){if(lateral)f.hip.x=-f.hip.x;f.ankles=[{...f.ankles[1],x:-f.ankles[1].x},{...f.ankles[0],x:-f.ankles[0].x}];f.pitches=[f.pitches[1],f.pitches[0]];}
 return f;
}
function pose(p:number,lateral:boolean){const out=openJumpArms(jumpPose(boxDrive340Frame(p,lateral),v(0,0,0),{yaw:lateral?20:-58,pitch:12,viewBox:lateral?'-40 -35 485 405':'25 -35 405 405'}));out.boxes=[{id:'drive-box',center:lateral?v(0,0,0):v(0,0,.25),width:lateral?.50:.55,depth:lateral?.65:.55,height:.20}];return out;}
export const alternatingBoxPushOffStudy=study('alternating-box-push-off','Alternating Box Push-off','交替蹬箱跳','一脚踩箱、一脚在后方地面，由箱上腿蹬伸起跳；空中交换双腿，再以另一脚落到箱顶，前后交替连续蹬跳。',p=>pose(p,false),[{phase:0,label:'左脚在箱上接回'},{phase:.16/1.64,label:'屈膝加载'},{phase:.46/1.64,label:'箱上腿蹬出'},{phase:.64/1.64,label:'空中交换双腿'},{phase:.50,label:'右脚接到箱顶'},{phase:.89,label:'再次交换'}],1640);
export const lateralBoxPushOffStudy=study('lateral-box-push-off','Lateral Box Push-off','侧向蹬箱跳','侧站矮箱旁，一脚在箱顶、一脚在外侧地面；箱上腿蹬起，身体越向另一侧，空中换脚后由另一脚踩箱，外侧脚落地。',p=>pose(p,true),[{phase:0,label:'右侧准备接回'},{phase:.16/1.64,label:'箱上腿屈膝加载'},{phase:.46/1.64,label:'向另一侧蹬起'},{phase:.64/1.64,label:'横移并交换脚'},{phase:.50,label:'另一侧接地踩箱'},{phase:.89,label:'反向越回'}],1640);
export const boxDrive340Studies=[alternatingBoxPushOffStudy,lateralBoxPushOffStudy] as const;
