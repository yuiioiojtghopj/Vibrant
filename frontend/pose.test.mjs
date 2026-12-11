import test from 'node:test';import assert from 'node:assert/strict';import {PoseTracker} from './src/pose-rules.js';
function pose(shape,aspect=1){const l=Array.from({length:33},()=>({x:.5,y:.5,visibility:0}));for(const [i,x,y] of shape){l[i]={x:x/aspect,y,visibility:.99};}return [l];}
const up=[[11,.5,.18],[23,.5,.43],[25,.5,.66],[27,.5,.9]],down=[[11,.32,.3],[23,.34,.56],[25,.58,.6],[27,.5,.9]];
function cycle(t,aspect=1){for(const [ms,s] of [[100,up],[500,up],[800,down],[1100,down],[1500,down],[2100,up]])t.update(pose(s,aspect),ms,aspect);}
test('full controlled squat increments once',()=>{const t=new PoseTracker('squat');cycle(t);assert.equal(t.count,1);t.update(pose(up),2400);assert.equal(t.count,1);});
test('aspect ratio corrected using image dimensions',()=>{const t=new PoseTracker('squat');cycle(t,16/9);assert.equal(t.count,1);});
test('occlusion does not complete a squat',()=>{const t=new PoseTracker('squat');t.update(pose(up),100);t.update(pose(up),500);t.update(pose(down),800);t.update(pose(down),1100);t.update([],1500);t.update(pose(up),2300);assert.equal(t.count,0);});
test('too fast and multiple people do not count',()=>{const t=new PoseTracker('squat');for(const [ms,s] of [[100,up],[500,up],[600,down],[900,down],[950,up]])t.update(pose(s),ms);assert.equal(t.count,0);const two=pose(up);two.push(two[0]);assert.equal(t.update(two,1200).valid,false);});
test('plank only accumulates stable visible time and caps frame gaps',()=>{const t=new PoseTracker('plank'),flat=[[11,.18,.5],[23,.5,.5],[25,.7,.5],[27,.9,.5]];for(let ms=100;ms<=2100;ms+=100)t.update(pose(flat),ms);assert.ok(t.seconds>1&&t.seconds<1.6);const n=t.seconds;t.update([],3000);assert.equal(t.seconds,n);t.update(pose(flat),3100);t.update(pose(flat),6000);assert.ok(t.seconds-n<=.21);});
