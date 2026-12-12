import { at,course,hop } from './jump-course500.js';
import type { Hop,Station } from './jump-course500.js';
import { rod } from './machine-common.js';
import { v } from './rig.js';
import { entry } from './catalog500-entry.js';
const both=at(),left=at(0,0,'left'),split=at(0,0,'split');
function drill(id:string,name:string,zh:string,guide:string,en:string,start:Station,hops:Hop[],yaw=-42,loaded=false){
 const motion=course(start,hops,yaw,loaded,id==='pogo-to-vertical-jump');
 const pose=id==='four-square-hops'?(phase:number)=>{
  const p=motion.pose(phase),rods=[];
  for(const d of [-.25,.25,.75])rods.push(rod('grid-x-'+d,v(d,.002,-.25),v(d,.002,.75),.002),rod('grid-z-'+d,v(-.25,.002,d),v(.75,.002,d),.002));
  p.apparatus={rods};return p;
 }:motion.pose;
 return entry('plyometric',id,name,zh,guide,en,motion.seconds,pose,motion.marks);
}
export const powerJumps500=[
 drill('two-to-one-jump-stick','Two-to-one Jump and Stick','双脚起跳单脚定住','双脚蹬地，左脚单独接地缓冲，停稳后再放下右脚。','Jump from both feet and absorb the landing on the left foot. Hold before lowering the right foot.',both,[hop(left)],15),
 drill('trap-bar-jump','Trap Bar Jump','六角杠负重跳','双手中立握六角杠，在框内预蹲、蹬地腾空，双脚落地时杠框随身体一起减速。','Hold the neutral handles and jump inside the frame. Keep the arms long as both feet land and the frame decelerates.',both,[hop(both,'loaded',.34)],50,true),
 drill('single-to-double-jump-stick','Single-leg Takeoff to Two-foot Landing','单脚起跳双脚落地','以左腿承重起跳，两脚在空中并到落点，双脚一起缓冲。','Drive off the left foot. Bring the free foot through and absorb on both feet together.',left,[hop(at(0,.28))]),
 drill('parallel-to-split-jump','Jump to Split Stance','并行起跳分腿落地','从平行站位向上跳，两脚在空中前后分开，低位停住。','Jump from a parallel stance and separate the feet fore and aft before landing.',both,[hop(split)],-64),
 drill('split-to-parallel-jump','Split Stance to Parallel Jump','分腿起跳并行落地','前后分腿蹬地，在空中收回前后脚，双脚平行落地。','Push off from a staggered stance, bring the feet level in flight and land in parallel.',split,[hop(both)],-64),
 drill('half-turn-jump-stick','Half-turn Jump and Stick','双脚半转跳定住','双脚起跳，在腾空阶段转身半周，面向反方向落地后逐步转回。','Make a half turn in flight. Land facing the other way, stabilize and step back around.',both,[hop(at(0,0,'both',Math.PI),'normal',.49)],25),
 drill('lateral-broad-jump-stick','Two-foot Lateral Broad Jump','双脚侧向跳远定住','身体朝前，两脚一起向侧方蹬出，在新位置双脚同时缓冲。','Face forward and project sideways from both feet. Stick the two-foot landing.',both,[hop(at(.58,0))],12),
 drill('backward-broad-jump','Backward Broad Jump','双脚后向跳远','面向前方，两脚蹬地向后移动，屈髋屈膝接回。','Keep facing forward, jump backward and absorb the landing on both feet.',both,[hop(at(0,-.49))],-68),
 drill('lateral-bound-to-vertical-hop','Lateral Bound to Vertical Hop','侧向跨跳接纵跳','左腿蹬出，右脚接住侧移后向上反弹，留在右脚落稳。','Bound from left to right, redirect on the right leg and hop straight up.',left,[hop(at(.48,0,'right'),'normal',.43,0),hop(at(.48,0,'right'),'normal',.45)],12),
 drill('broad-to-vertical-jump','Broad Jump to Vertical Jump','立定跳远接纵跳','向前跳远，以短暂双脚缓冲把前冲转为垂直起跳。','Jump forward, brake on both feet and redirect the next takeoff vertically.',both,[hop(at(0,.60),'normal',.48,0),hop(at(0,.60),'normal',.49)],-65),
 drill('tuck-to-broad-jump','Tuck Jump to Broad Jump','收腿跳接跳远','第一跳向上收膝，脚落地后转为向前跳远。','Tuck the knees on the first vertical jump. Land and drive forward on the next jump.',both,[hop(both,'tuck',.52,0),hop(at(0,.65),'normal',.48)],-60),
 drill('pogo-to-vertical-jump','Pogos to Maximal Vertical Jump','踝跳接最大纵跳','两次短促踝跳后加深屈膝和摆臂，完成一次更高的纵跳。','Make two short ankle hops, then use a deeper dip and arm swing for a higher vertical jump.',both,[hop(both,'ankle',.20,0),hop(both,'ankle',.20,0),hop(both,'normal',.53)],-38),
 drill('standing-triple-jump','Standing Triple Jump','立定三级跳','左脚起跳并以左脚落地，跨到右脚，再从右脚蹬出双脚落地。','Hop from left to left, step onto the right foot and jump from the right to a two-foot finish.',left,[hop(at(0,.41,'left'),'normal',.39,0),hop(at(0,.84,'right'),'normal',.42,0),hop(at(0,1.27),'normal',.46)],-60),
 drill('four-square-hops','Four-square Hops','四方格连续跳','双脚依次向右、向前、向左、向后跳，身体朝向保持一致。','Visit the four corners with both feet, moving right, forward, left and back without turning.',both,[hop(at(.50,0),'ankle',.27,0),hop(at(.50,.50),'ankle',.27,0),hop(at(0,.50),'ankle',.27,0),hop(both,'ankle',.27)],34)
];
