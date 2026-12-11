<script setup>
import {ref,onMounted,onUnmounted} from 'vue';
import {Play,Pause,Volume2,AudioLines} from 'lucide-vue-next';
import {audioState,toggleMusic,setVolume,waveform} from '../audio.js';
import {api,state} from '../api.js';
const canvas=ref(null);let raf;
function draw(){const c=canvas.value;if(c){const w=c.clientWidth,h=56;c.width=w*devicePixelRatio;c.height=h*devicePixelRatio;const x=c.getContext('2d');x.scale(devicePixelRatio,devicePixelRatio);x.clearRect(0,0,w,h);const data=waveform();x.fillStyle=audioState.playing?'#ffb774':'#64735f';const bars=42,gap=w/bars;for(let i=0;i<bars;i++){const value=data?Math.max(2,data[i*2]/255*46):2;x.fillRect(i*gap,(h-value)/2,Math.max(2,gap-4),value);}}raf=requestAnimationFrame(draw);}
async function volumeChange(v){setVolume(v);try{await api('/api/v1/preferences',{...state.preferences,volume:v});state.preferences.volume=v;}catch{}}
onMounted(()=>{setVolume(state.preferences.volume);audioState.voice=state.preferences.voice;draw();});onUnmounted(()=>cancelAnimationFrame(raf));
</script>
<template><div class="music-deck"><button class="music-toggle" :aria-label="audioState.playing?'暂停音乐':'播放训练音乐'" @click="toggleMusic"><Pause v-if="audioState.playing"/><Play v-else/></button><div class="track-title"><small>STRIDE RADIO</small><strong>{{audioState.mode==='recovery'?'RESET & RECOVER':'OWN YOUR PACE'}}</strong><span>{{audioState.playing?'音乐已开启':'点击播放，进入训练节奏'}}</span></div><div class="waveform"><canvas ref="canvas" aria-label="当前音乐频谱"/><small>{{({training:116,warmup:96,recovery:80})[audioState.mode]}} BPM · {{audioState.mode==='recovery'?'恢复':audioState.mode==='warmup'?'热身':'训练'}}</small></div><div class="volume"><Volume2 :size="16"/><el-slider v-model="audioState.volume" :max="65" aria-label="音乐音量" @change="volumeChange"/></div></div></template>
