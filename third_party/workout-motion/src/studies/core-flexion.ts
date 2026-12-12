import { routeStation } from './cable-common.js';
import { coreStudy as study } from "./core-common.js";
import { add, dot, mul, sub, unit, v } from "./rig.js";
import type { MotionStudy } from "./rig.js";
import { arm, cycle, SIDES, stages } from "./expansion-common.js";
import { coreHand, supineCore } from "./core-common.js";
import { quadrupedPose } from "./bodyweight-common.js";
import { applyTorsoCurve, torsoFrameAt, torsoSurfaceLocal } from "./torso-curve.js";
import { attachRope, cableStation } from "./cable-common.js";

export const crunch: MotionStudy = study("crunch", "Crunch", "卷腹", "骨盆与双脚稳定，胸廓卷起后缓慢落回。", phase => {
  const pose = supineCore(.98 * cycle(phase));
  for (const [side, sign] of SIDES) {
    const t = side === "left" ? .5908415 : .9860086, frame = torsoFrameAt(pose, t), contact = torsoSurfaceLocal(pose, t, -sign * .0549314);
    const desired = add(mul(frame.side,-sign),mul(frame.up,1.775097));
    const forward = unit(sub(desired,mul(contact.normal,dot(desired,contact.normal)))), palm = add(contact.point,mul(contact.normal,.022));
    // Stagger the crossed arms in height; both wrists approach along the true
    // chest tangent, while the elbows keep the forearms outside its volume.
    const pole = add(add(mul(frame.side,sign),mul(frame.up,side === "left" ? -1.52355 : -.140897)),mul(frame.front,side === "left" ? 4.68785 : 2.33801));
    coreHand(pose, side, sub(palm,mul(forward,.05)),pole,forward,contact.normal);
  }
  return pose;
}, stages("仰卧屈膝", "胸廓卷起", "肩胛离地"), 4200);

export const cableCrunch: MotionStudy = study("cable-crunch", "Kneeling Cable Crunch", "跪姿绳索卷腹", "膝与骨盆稳定，绳端留在头侧，以胸廓向下卷曲带动负重。", phase => {
  const pose = quadrupedPose(), a = cycle(phase), anchor = v(0, 2.05, -.82);
  applyTorsoCurve(pose, { pelvisUp: v(0, Math.cos(.15), Math.sin(.15)), flexion: .10 + 1.20 * a });
  const end = torsoFrameAt(pose, 1);
  for (const [side, sign] of SIDES) {
    const wrist = add(add(add(end.center, mul(end.up, .17)), mul(end.front, .075)), mul(end.side, sign * .255));
    arm(pose.joints, side, wrist, add(mul(end.side, sign), mul(end.front, .8)));
  }
  delete pose.handContacts;
  cableStation(pose, "crunch", anchor, 2.18);
  attachRope(pose, anchor, .47);
  pose.camera = { yaw: 59, pitch: 13, viewBox: "-15 0 400 355" };
  return routeStation(pose);
}, stages("高位绳索跪姿", "胸廓向骨盆卷起", "保持髋位的卷腹末端"), 4400);

export const flexionCoreStudies = [crunch, cableCrunch] as const;
