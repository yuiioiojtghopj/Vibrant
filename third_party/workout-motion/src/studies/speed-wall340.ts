import { add, blend, v } from './rig.js';
import { study, X, Y } from './expansion-common.js';
import { frame, jumpPose, norm, plantedAnkle, smooth } from './plyometric-common.js';
import { supportHand } from './bodyweight-common.js';
import { pad } from './machine-common.js';

/** The wall supplies upper-body support throughout both drills. */
export function wallAcceleration340Pose(phase:number,rapid=false){
 const p=norm(phase),half=p<.5?0:1,q=p*2-half,hip=v(0,.86,.45),f=frame(hip, [v(0,0,0),v(0,0,0)],.50);
 for(const side of [0,1] as const){
  const sign=side===0?-1:1,flat=v(sign*.14,.07,0),ground=plantedAnkle(flat,-.25),high=add(hip,v(sign*.14,-.40,.26));
  const startsRaised=side===half;
  // March puts the descending foot down before lifting its partner. Switch exchanges both together.
  const u=rapid?smooth((q-.30)/.30):smooth(startsRaised?q/.43:(q-.57)/.43),lift=startsRaised?1-u:u;
  f.ankles[side]=blend(ground,high,lift);f.pitches[side]=-.25+.40*lift;
  if(rapid&&q>.30&&q<.60)f.ankles[side].y+=.08*Math.sin(Math.PI*(q-.30)/.30)**2;
 }
 const out=jumpPose(f,v(0,0,0),{yaw:-112,pitch:13,viewBox:'0 15 450 365'});
 for(const [side,sign] of [['left',-1],['right',1]] as const)supportHand(out,side,v(sign*.28,1.30,1.18),v(sign*.6,-.2,-.5),Y,v(0,0,-1));
 out.apparatus={pads:[{...pad('fixed-wall',v(0,1,1.18),Y,2,1.02,v(0,0,-1),X,.03),backdrop:true}]};return out;
}
export const wallAccelerationMarchStudy=study('wall-acceleration-march','Wall Acceleration March','扶墙加速踏步','双掌固定抵墙，身体从脚踝整体前倾；先放下抬起的脚，再换侧抬膝，始终保留至少一脚支撑。',p=>wallAcceleration340Pose(p),[{phase:0,label:'左膝上提右脚支撑'},{phase:.215,label:'左脚回落双脚接地'},{phase:.50,label:'右膝上提左脚支撑'},{phase:.715,label:'右脚回落双脚接地'}],2400);
export const wallAccelerationSwitchStudy=study('wall-acceleration-switch','Wall Acceleration Switch','扶墙加速换腿','双掌保持抵墙，快速同时交换高低腿，接地后短暂停稳；换腿中双脚短暂离地，躯干由墙面支撑稳定。',p=>wallAcceleration340Pose(p,true),[{phase:0,label:'左膝抬起准备'},{phase:.225,label:'双腿同时快速交换'},{phase:.30,label:'左脚接地定住'},{phase:.50,label:'右膝上提准备'},{phase:.725,label:'再次快速换腿'},{phase:.80,label:'右脚接地定住'}],1600);
export const wallSpeed340Studies=[wallAccelerationMarchStudy,wallAccelerationSwitchStudy] as const;
