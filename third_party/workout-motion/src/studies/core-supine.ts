import { coreStudy as study } from "./core-common.js";
import { add, blend, dot, mul, sub, unit, v } from "./rig.js";
import { cycle, SIDES, stages, Y, Z } from "./expansion-common.js";
import { foot, legTo, supportHand } from "./bodyweight-common.js";
import { coreHand, moveTorso, straightLeg, supineCore, SUPINE_PELVIS_ANGLE } from "./core-common.js";
import { applyTorsoCurve, torsoFrameAt, torsoSurfaceAt } from "./torso-curve.js";

export const reverseCrunch = study("reverse-crunch", "Reverse Crunch", "反向卷腹", "肩背和双掌保持支撑，骨盆卷离地面；双腿随骨盆抬起。", phase => {
  const a = cycle(phase), flexion = .84 * a, pose = supineCore(), j = pose.joints;
  const support = torsoSurfaceAt(pose, .78, -Math.PI / 2);
  applyTorsoCurve(pose, { pelvisUp: v(0, Math.sin(SUPINE_PELVIS_ANGLE - flexion), -Math.cos(SUPINE_PELVIS_ANGLE - flexion)), flexion });
  moveTorso(pose, sub(support, torsoSurfaceAt(pose, .78, -Math.PI / 2)));
  const end = torsoFrameAt(pose, 1), neckY = .1151;
  j.neck = v(0, neckY, end.center.z - Math.sqrt(.115 ** 2 - (neckY - end.center.y) ** 2));
  j.head = add(j.neck, v(0, -.017, -Math.sqrt(.120 ** 2 - .017 ** 2)));
  for (const [side, sign] of SIDES) {
    const thigh = v(0, Math.cos(.10 + .28 * a), -Math.sin(.10 + .28 * a)), knee = add(j[`${side}Hip`], mul(thigh, .445));
    j[`${side}Knee`] = knee;
    foot(pose, side, add(knee, v(0, 0, .425)), Y, v(0, 0, -1));
    supportHand(pose, side, v(sign * .32, 0, .05), v(sign, .25, .1));
  }
  return pose;
}, stages("仰卧抬膝", "骨盆向胸廓卷起", "尾骨离地"), 4400);

export const lyingLegRaise = study("lying-leg-raise", "Lying Leg Raise", "仰卧举腿", "肩背与骨盆稳定，双腿由低位一起抬起，再缓慢下放。", phase => {
  const pose = supineCore(), angle = .18 + 1.24 * cycle(phase);
  for (const [side, sign] of SIDES) {
    straightLeg(pose, side, v(0, Math.sin(angle), Math.cos(angle)));
    supportHand(pose, side, v(sign * .32, 0, .26), v(sign, .25, .1));
  }
  return pose;
}, stages("直腿低位悬停", "双腿受控上举", "接近竖直"), 4500);

export const bicycleCrunch = study("bicycle-crunch", "Bicycle Crunch", "自行车卷腹", "肩胛离地，胸廓转向对侧屈膝，另一条腿伸展；双手轻放头侧。", phase => {
  const t = phase - Math.floor(phase), wave = Math.sin(2 * Math.PI * t);
  const pose = supineCore(.54, .58 * wave), j = pose.joints, end = torsoFrameAt(pose, 1);
  for (const [side, s] of SIDES) {
    const extending = (1 + s * wave) / 2, thighAngle = -.12 + 1.45 * extending;
    const knee = add(j[`${side}Hip`], v(0, .445 * Math.cos(thighAngle), .445 * Math.sin(thighAngle)));
    j[`${side}Knee`] = knee;
    foot(pose, side, add(knee, v(0, .425 * Math.sin(.18 * extending), .425 * Math.cos(.18 * extending))), Y, v(0, 0, -1));
    const headUp = unit(sub(j.head, j.neck)), headSide = unit(sub(end.side, mul(headUp, dot(end.side, headUp))));
    const center = add(add(j.head, mul(headSide, s * .0925)), mul(headUp, -.012)), wrist = sub(center, mul(headUp, .05));
    coreHand(pose, side, wrist, add(mul(end.side, s), mul(end.front, .10)), headUp, mul(headSide, s));
  }
  return pose;
}, [{ phase: 0, label: "连续交替蹬伸" }, { phase: .25, label: "胸廓转向左膝" }, { phase: .5, label: "连续换侧" }, { phase: .75, label: "胸廓转向右膝" }], 4000);

export const heelTouch = study("heel-touch", "Alternating Heel Touch", "仰卧交替摸脚跟", "肩胛保持离地，胸廓交替侧屈，同侧手掌靠近脚跟。", phase => {
  const t = phase - Math.floor(phase), wave = Math.sin(2 * Math.PI * t);
  const pose = supineCore(.40, 0, -.42 * wave), j = pose.joints;
  for (const [side, sign] of SIDES) {
    legTo(pose, side, v(sign * .29, .07, .36), Y);
    const shoulder = j[`${side}Shoulder`], rest = v(sign * .36, shoulder.y - .015, shoulder.z + .52);
    // The finger front reaches the actual rear shoe plane (.36-.065),
    // while palm and forearm remain outside the pelvis and thigh volumes.
    const target = v(sign * .29, .035, .36 - .065 - .125);
    coreHand(pose, side, blend(rest, target, (1 - sign * wave) / 2), v(sign, .35, 0), Z, Y);
  }
  return pose;
}, [{ phase: 0, label: "屈膝、肩胛离地" }, { phase: .25, label: "左侧屈并伸手" }, { phase: .5, label: "连续换侧" }, { phase: .75, label: "右侧屈并伸手" }], 4200);

export const supineCoreStudies = [reverseCrunch, lyingLegRaise, bicycleCrunch, heelTouch] as const;
