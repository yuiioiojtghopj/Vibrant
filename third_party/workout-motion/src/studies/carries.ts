import { add, v } from "./rig.js";
import type { StudyPose } from "./rig.js";
import { arm, body, neutralPairWeights, SIDES, study } from "./expansion-common.js";
import { foot } from "./bodyweight-common.js";

/** A walking cycle in a camera frame travelling at .60 m per stride.
 * During stance ankle.z decreases at exactly that speed: the planted foot is
 * stationary in the world. The swing curve matches that velocity at both ends.
 */
function step(phase: number) {
  const t = phase - Math.floor(phase), stance = .60;
  if (t < stance) return v(0, .07, .20 - .60 * t);
  const s = (t - stance) / (1 - stance), ease = s * s * (3 - 2 * s);
  const z = -.16 + .36 * ease - .24 * (2 * s ** 3 - 3 * s * s + s);
  return v(0, .07 + .105 * Math.sin(Math.PI * s) ** 2, z);
}

export function farmerFrame(phase: number, transfer: boolean) {
  const t = phase - Math.floor(phase), wave = Math.cos(2 * Math.PI * t);
  const hips = v(transfer ? -.080 * Math.sin(2 * Math.PI * (t - .05)) : .012 * Math.sin(2 * Math.PI * t), .896 + .008 * Math.cos(4 * Math.PI * t), 0);
  const up = v(0, Math.cos(.045), Math.sin(.045));
  const ankles = [add(step(t), v(-.135, 0, 0)), add(step(t + .5), v(.135, 0, 0))] as const;
  const pose: StudyPose = { joints: body(hips, up, ankles), feet: "air", shorts: { hipFlexion: true, anchoredWaist: true },
    localOcclusion: { hips: true }, surfaceFeet: true, exactSurfaceContours: true,
    camera: { yaw: 55, pitch: 10, viewBox: "-5 10 380 345" }, groundContacts: [] };
  for (const [side, sign] of SIDES) {
    foot(pose, side, ankles[sign === -1 ? 0 : 1]);
    const shoulder = pose.joints[`${side}Shoulder`];
    arm(pose.joints, side, add(shoulder, v(sign * .125, -.568, sign * .025 * wave)), v(sign, -.4, .2));
  }
  return { ...neutralPairWeights(pose), occlusion: 'surface' as const, supportOcclusion: true };
}
export const farmersWalkStudy = study("farmers-walk", "Farmer’s Walk", "农夫行走", "双手在体侧稳定持铃，左右脚连续迈步；镜头跟随身体前进，承重脚在地面保持稳定。", phase => farmerFrame(phase,true), [{ phase: 0, label: "左脚承重、右脚前移" }, { phase: .25, label: "连续迈步" },
  { phase: .5, label: "右脚承重、左脚前移" }, { phase: .75, label: "连续迈步" }], 1600);
