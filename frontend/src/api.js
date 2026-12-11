import {reactive} from 'vue';
export const state=reactive({loaded:false,user:null,profile:{data:{},revision:0},validation:{ready:false,issues:[]},plans:[],sessions:[],tests:[],meal_logs:[],messages:[],updates:[],catalog:{exercises:{},meals:{}},test_types:{},preferences:{voice:true,motion:true,volume:24},today:'',server_time:0});
export async function api(path,body,timeout=85000){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
 try{const r=await fetch(path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json','X-Stride-Client':'local-ui'},body:body===undefined?undefined:JSON.stringify(body),signal:ctrl.signal});const result=await r.json();if(!r.ok){if(r.status===401)location.replace('/?expired=1');const error=new Error(result.error||'请求未完成，请重试。');error.status=r.status;error.details=result.details;throw error;}return result;}catch(e){if(e.name==='AbortError')throw new Error('请求超时，记录不会自动记为成功，请刷新确认后重试。');throw e;}finally{clearTimeout(timer);}
}
export async function refresh(){const data=await api('/api/v1/bootstrap');Object.assign(state,data,{loaded:true,preferences:{voice:true,motion:true,volume:24,...data.preferences}});return data;}
export const activePlan=()=>state.plans.find(p=>p.status==='active');
export const activeSession=()=>state.sessions.find(s=>['active','awaiting_feedback'].includes(s.status));
export const getStages=plan=>plan.blocks.flatMap((b,i)=>Array.from({length:b[1]},(_,j)=>({id:b[0],block:i,set:j+1,sets:b[1],target:b[2],unit:state.catalog.exercises[b[0]].unit,rest:state.catalog.exercises[b[0]].rest})));
export function clock(value){const n=Math.max(0,Math.ceil(value));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
export function timeText(sec){return sec?new Date(sec*1000).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):'—';}
