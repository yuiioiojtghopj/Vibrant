import {FilesetResolver,PoseLandmarker} from '@mediapipe/tasks-vision';
let model;
self.onmessage=async({data})=>{
 try{
  if(data.type==='init'){const files=await FilesetResolver.forVisionTasks(data.base+'/models/wasm',true);model=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:data.base+'/models/pose_landmarker_lite.task',delegate:'CPU'},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.6,minPosePresenceConfidence:.6,minTrackingConfidence:.6,outputSegmentationMasks:false});self.postMessage({type:'ready'});}
  if(data.type==='frame'&&model){try{const r=model.detectForVideo(data.bitmap,data.time);self.postMessage({type:'result',landmarks:r.landmarks,time:data.time});}finally{data.bitmap.close();}}
  if(data.type==='close'){model?.close();model=null;self.close();}
 }catch(e){data.bitmap?.close();self.postMessage({type:'error',message:String(e.message||'姿态模型无法加载')});}
};
