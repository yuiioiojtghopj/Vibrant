import {reactive} from 'vue';
export const audioState=reactive({playing:false,volume:24,mode:'training',voice:true,voiceAvailable:true});
let context,gain,analyser,scheduler,next=0,beat=0,ducked=false,lastSpeech=0;
const bpm=()=>({training:116,warmup:96,recovery:80}[audioState.mode]||116);
function volume(){if(gain&&context)gain.gain.setTargetAtTime(audioState.volume/100*(ducked?.16:1),context.currentTime,.04);}
function tone(freq,at,length,amount,type='sine'){const o=context.createOscillator(),g=context.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(amount,at+.01);g.gain.exponentialRampToValueAtTime(.001,at+length);o.connect(g);g.connect(gain);o.start(at);o.stop(at+length+.02);}
function tick(){while(next<context.currentTime+.15){if(beat%2===0)tone(58,next,.17,.35);if(beat%4===2)tone(180,next,.06,.06,'triangle');tone([130.81,164.81,196,164.81][Math.floor(beat/8)%4],next,.23,.045,'triangle');if(beat%2)tone(4200,next,.02,.012,'square');next+=60/bpm()/2;beat++;}}
export async function toggleMusic(){if(audioState.playing){stopMusic();return;}context??=new(window.AudioContext||window.webkitAudioContext)();await context.resume();if(!gain){gain=context.createGain();analyser=context.createAnalyser();analyser.fftSize=256;gain.connect(analyser);analyser.connect(context.destination);}audioState.playing=true;volume();next=context.currentTime+.03;beat=0;scheduler=setInterval(tick,30);tick();}
export function stopMusic(){clearInterval(scheduler);audioState.playing=false;if(gain&&context)gain.gain.setTargetAtTime(0,context.currentTime,.05);}
export function setVolume(v){audioState.volume=v;volume();}
export function setMode(mode){audioState.mode=mode;}
export function waveform(){if(!analyser||!audioState.playing)return null;const bytes=new Uint8Array(analyser.frequencyBinCount);analyser.getByteFrequencyData(bytes);return bytes;}
export function speechAvailable(){return typeof window!=='undefined'&&'speechSynthesis'in window;}
export function stopVoice(){if(speechAvailable())speechSynthesis.cancel();ducked=false;volume();}
export function speak(text,{priority=false,interval=7000}={}){
 if(!audioState.voice||!speechAvailable()){audioState.voiceAvailable=speechAvailable();return false;}
 const now=Date.now();if(!priority&&(now-lastSpeech<interval||speechSynthesis.speaking))return false;
 if(priority)speechSynthesis.cancel();lastSpeech=now;
 const item=new SpeechSynthesisUtterance(text),voices=speechSynthesis.getVoices();item.voice=voices.find(v=>v.lang.startsWith('zh')&&v.localService)||voices.find(v=>v.lang.startsWith('zh'))||null;item.lang='zh-CN';item.rate=1;item.volume=1;
 item.onstart=()=>{ducked=true;volume();};item.onend=item.onerror=()=>{ducked=false;volume();};speechSynthesis.speak(item);return true;
}
