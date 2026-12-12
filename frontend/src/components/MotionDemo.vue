<script setup>
import {ref,onMounted,onBeforeUnmount,watch} from 'vue';
import {Play,Pause,RotateCcw} from 'lucide-vue-next';
import {state} from '../api.js';
import {motions,lessons} from '../teaching.js';
const props=defineProps({exerciseId:String});
const host=ref(null),playing=ref(false),ready=ref(false),error=ref(''),isometric=ref(false),speed=ref(1),phase=ref(0),reduced=ref(false);
let player,disposed=false,media;
function syncPreference(){reduced.value=media?.matches||state.preferences.motion===false;if(reduced.value)player?.pause();}
onMounted(async()=>{media=matchMedia('(prefers-reduced-motion: reduce)');media.addEventListener('change',syncPreference);syncPreference();
 if(!motions[props.exerciseId])return;
 try{const engine=await import('../../third_party-motion.js');if(disposed)return;
  isometric.value=!!engine.getExercise(motions[props.exerciseId]).isometric;
  player=engine.createPlayer(host.value,motions[props.exerciseId],{title:lessons[props.exerciseId].name+'动作示意',autoplay:!reduced.value&&!isometric.value,onStateChange:v=>playing.value=v});ready.value=true;
 }catch{error.value='动作示意暂未加载，请先查看下方文字要领。';}
});
watch(()=>state.preferences.motion,syncPreference);
function toggle(){if(playing.value)player?.pause();else player?.play();}
function seek(v){player?.pause();player?.seek(v/100);}
function reset(){phase.value=0;seek(0);}
onBeforeUnmount(()=>{disposed=true;player?.destroy();media?.removeEventListener('change',syncPreference);});
</script>
<template><div class="motion-demo"><div v-if="motions[exerciseId]" class="motion-stage" :data-playing="playing"><div ref="host" class="motion-canvas"></div><span v-if="!ready" class="motion-loading">{{error||'正在准备动作示意…'}}</span></div><div v-else class="motion-stage motion-missing"><span class="motion-number">MOVE<br>AT YOUR PACE.</span><p>此动作暂未收录匹配动图</p><small>先看文字要领，听一遍讲解再开始。</small></div>
<div v-if="ready" class="motion-controls"><template v-if="!isometric"><button class="lesson-icon-button" :disabled="reduced" @click="toggle"><Pause v-if="playing" :size="17"/><Play v-else :size="17"/>{{playing?'暂停示意':'播放示意'}}</button><select v-model.number="speed" aria-label="演示速度" @change="player?.setSpeed(speed)"><option :value=".5">0.5× 慢速</option><option :value="1">1× 正常</option></select><button class="lesson-icon-button" @click="reset" aria-label="重置演示"><RotateCcw :size="16"/></button><label class="motion-seek">定格查看<input v-model.number="phase" type="range" min="0" max="100" aria-label="动作定格位置" @input="seek(phase)"></label></template><span v-else>静态保持动作 · 示意图无需循环起伏</span></div>
<p v-if="reduced&&!isometric&&ready" class="muted note">已遵循减少动态效果设置，可拖动滑块分段查看。</p><p class="muted note">{{lessons[exerciseId].demo_note||'动作示意用于理解顺序与姿态，实际幅度与速度以自身可控制的范围为准。'}}</p></div></template>
