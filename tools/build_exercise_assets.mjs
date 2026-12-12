// Reproduce local SVG posters and GIFs from the pinned, licensed motion source.
// Requires npm ci --prefix frontend and Microsoft Edge. No network at build time.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import {build} from '../frontend/node_modules/vite/dist/node/index.js';
import playwright from '../frontend/node_modules/playwright/index.mjs';
import gifenc from '../frontend/node_modules/gifenc/dist/gifenc.js';
const {GIFEncoder,quantize,applyPalette}=gifenc;
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root);
const mapping=JSON.parse(fs.readFileSync('resources/teaching/motion-map.json','utf8'));
const lessons=JSON.parse(fs.readFileSync('resources/teaching/lessons.zh-CN.json','utf8'));
await build({configFile:false,logLevel:'error',build:{ssr:'third_party/workout-motion/src/h2.ts',outDir:'data/motion-build',rollupOptions:{output:{entryFileNames:'h2.mjs'}}}});
const {renderSvg,getExercise}=await import(pathToFileURL(path.join(root,'data/motion-build/h2.mjs')));
fs.mkdirSync('public/exercises',{recursive:true});
const browser=await playwright.chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage();const manifest=[];
try{for(const [id,motion] of Object.entries(mapping)){
 const exercise=getExercise(motion);if(!exercise)throw Error('Unmapped exercise '+motion);
 // Keep poster transparent; all labels and provenance live beside it in the UI.
 const poster=renderSvg(motion,{phase:.44,size:400,title:lessons[id].name+'动作示意'});
 fs.writeFileSync(`public/exercises/${id}.svg`,poster);
 const gif=GIFEncoder(),frames=exercise.isometric?1:48;let palette;const reuse=process.argv.includes('--resume')&&fs.existsSync(`public/exercises/${id}.gif`);const started=Date.now();
 for(let n=0;n<(reuse?0:frames);n++){
  const svg=renderSvg(motion,{phase:n/frames,size:400,title:lessons[id].name+'动作示意'});
  const bytes=await page.evaluate(async svg=>{const canvas=document.createElement('canvas');canvas.width=400;canvas.height=440;const ctx=canvas.getContext('2d');ctx.fillStyle='#26382c';ctx.fillRect(0,0,400,440);const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{const image=new Image();image.src=url;await image.decode();ctx.drawImage(image,0,0,400,400);}finally{URL.revokeObjectURL(url);}ctx.fillStyle='#cde4b5';ctx.font='bold 12px Arial';ctx.fillText('STRIDE / MOVEMENT STUDY',16,410);ctx.fillStyle='#a5b49b';ctx.font='9px Arial';ctx.fillText('workout-motion / februarysea · PolyForm Noncommercial 1.0.0',16,429);const bytes=ctx.getImageData(0,0,400,440).data;let result='';for(let i=0;i<bytes.length;i+=8192)result+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(result);},svg);
  const data=new Uint8Array(Buffer.from(bytes,'base64'));palette??=quantize(data,128);const index=applyPalette(data,palette);gif.writeFrame(index,400,440,{palette,delay:exercise.durationMs/frames,repeat:0});
 }
 if(!reuse){gif.finish();fs.writeFileSync(`public/exercises/${id}.gif`,gif.bytes());}manifest.push({exercise_id:id,motion_id:motion,frames,isometric:!!exercise.isometric,duration_ms:exercise.durationMs,source_commit:'d9df00ea1eb6f87633001673272222ee6a5e0736',license:'PolyForm-Noncommercial-1.0.0'});
 console.log(`ASSET ${id}: ${frames} frame(s), ${Date.now()-started} ms`);
}}finally{await browser.close();}
fs.writeFileSync('public/exercises/assets-manifest.json',JSON.stringify(manifest,null,2)+'\n');
for(const file of ['LICENSE','NOTICE'])fs.copyFileSync('third_party/workout-motion/'+file,'public/exercises/workout-motion-'+file+'.txt');
console.log('ASSET_EXPORT_PASS '+manifest.length+' matched illustrations (static holds preserved)');
