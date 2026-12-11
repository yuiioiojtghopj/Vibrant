export function angle(a,b,c){const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y],d=Math.hypot(...u)*Math.hypot(...v);return d<1e-6?null:Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/d)))*180/Math.PI;}
const SIDES=[[11,23,25,27],[12,24,26,28]];
export class PoseTracker{
 constructor(exercise){this.exercise=exercise;this.reset();}
 reset(){this.count=0;this.seconds=0;this.phase='wait';this.phaseAt=0;this.cycleAt=0;this.last=0;this.stableAt=0;this.stats={good_frames:0,total_frames:0,errors:{}};this.side=null;}
 result(valid,cue,reason,extra={}){if(!valid)this.stats.errors[reason]=(this.stats.errors[reason]||0)+1;else this.stats.good_frames++;return {valid,cue,reason,count:this.count,seconds:this.seconds,phase:this.phase,...extra};}
 update(poses,now,aspect=1){
  const dt=this.last?Math.min(.2,Math.max(0,(now-this.last)/1000)):0;this.last=now;this.stats.total_frames++;
  if(!Array.isArray(poses)||poses.length!==1){this.phase='wait';this.stableAt=0;return this.result(false,poses?.length>1?'请保持只有一人入镜。':'请让全身进入画面，侧面朝向摄像头。','visibility');}
  const l=poses[0];const visibility=ids=>Math.min(...ids.map(i=>l[i]?.visibility??0));
  if(!this.side||visibility(this.side)<.55)this.side=visibility(SIDES[0])>=visibility(SIDES[1])?SIDES[0]:SIDES[1];
  if(visibility(this.side)<.6||this.side.some(i=>!l[i]||l[i].x<.02||l[i].x>.98||l[i].y<.02||l[i].y>.98)){this.phase='wait';this.stableAt=0;return this.result(false,'关键关节不清晰，请调整距离与光线。','visibility');}
  const [shoulder,hip,knee,ankle]=this.side.map(i=>({...l[i],x:l[i].x*aspect}));
  const width=Math.hypot(shoulder.x-ankle.x,shoulder.y-ankle.y);if(width<.25){this.phase='wait';return this.result(false,'请适当靠近摄像头并保持全身可见。','visibility');}
  if(this.exercise==='plank'){
   const a=angle(shoulder,hip,ankle);const horizontal=Math.abs(shoulder.y-ankle.y)<Math.abs(shoulder.x-ankle.x)*.7;
   if(!horizontal||a===null||a<160){this.stableAt=0;const lineY=shoulder.y+(ankle.y-shoulder.y)*(hip.x-shoulder.x)/(ankle.x-shoulder.x||1);return this.result(false,!horizontal?'请采用侧面机位，完整展示平板姿态。':hip.y>lineY?'髋部有下沉，轻轻收紧核心，保持自然呼吸。':'髋部略高，调整到舒适稳定的位置。',!horizontal?'view':'alignment',{angle:a});}
   if(!this.stableAt)this.stableAt=now;if(now-this.stableAt>500)this.seconds+=dt;this.phase='hold';return this.result(true,'保持稳定，自然呼吸。','good',{angle:a});
  }
  const a=angle(hip,knee,ankle);if(a===null)return this.result(false,'暂时无法判断，请调整机位。','visibility');
  const torso=Math.atan2(Math.abs(shoulder.x-hip.x),Math.abs(shoulder.y-hip.y))*180/Math.PI;
  if(torso>65){this.phase='wait';this.stableAt=0;return this.result(false,'上身前倾较大，先调整到可控制的位置。','torso',{angle:a});}
  if(this.phase==='wait'){if(a>160){if(!this.stableAt)this.stableAt=now;if(now-this.stableAt>=300){this.phase='up';this.phaseAt=now;}}else this.stableAt=0;}
  else if(this.phase==='up'&&a<145){this.phase='descending';this.cycleAt=now;this.stableAt=0;}
  else if(this.phase==='descending'){
   if(a<=120&&a>=55){if(!this.stableAt)this.stableAt=now;if(now-this.stableAt>=250){this.phase='down';this.phaseAt=now;}}
   else if(a>160){this.phase='up';this.stableAt=0;return this.result(false,'这次幅度不足以判断完整动作，请在无不适范围内慢慢完成。','range',{angle:a});}
  }else if(this.phase==='down'&&a>160){if(now-this.cycleAt>=1200){this.count++;this.phase='up';this.phaseAt=now;this.stableAt=0;return this.result(true,'这一遍完成，保持自己的节奏。','good',{angle:a,repetition:true});}this.phase='wait';this.stableAt=0;return this.result(false,'动作偏快，请放慢速度，平稳起落。','speed',{angle:a});}
  return this.result(true,this.phase==='down'?'平稳起身，保持呼吸。':'缓慢下蹲，在无不适范围内完成。','good',{angle:a});
 }
}
export const CONNECTIONS=[[11,12],[11,23],[12,24],[23,24],[11,13],[13,15],[12,14],[14,16],[23,25],[25,27],[24,26],[26,28],[27,29],[29,31],[28,30],[30,32]];
