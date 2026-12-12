import { coreStudy as study } from "./core-common.js";
import { add, mul, v } from "./rig.js";
import { cycle, SIDES, stages } from "./expansion-common.js";
import { floorBody } from "./bodyweight-common.js";
import { coreHand, straightLeg } from "./core-common.js";
import { applyTorsoCurve, torsoFrameAt, torsoRadii } from "./torso-curve.js";

/** Solve pelvic pitch around a fixed hip support, not a whole-body lift. */
function pronePitch(extension: number): number {
  const samples = Array.from({ length: 401 }, (_, i) => {
    const t = .02 + i * 1.02 / 400, at = Math.min(t, 1), q = extension * at, radius = torsoRadii(t).depth;
    const cy = .49 * (1 - Math.cos(q)) / extension + .49 * (t - at) * Math.sin(q);
    const cz = .49 * Math.sin(q) / extension + .49 * (t - at) * Math.cos(q);
    return [cy - radius * Math.cos(q), cz + radius * Math.sin(q)];
  });
  let low = -.50, high = .20;
  for (let i = 0; i < 28; i++) {
    const angle = (low + high) / 2, c = Math.cos(angle), s = Math.sin(angle);
    const floor = .1161 + Math.min(...samples.map(([y, z]) => y * c + z * s));
    if (floor < .0003) low = angle; else high = angle;
  }
  return (low + high) / 2;
}

export const superman = study("superman", "Superman", "俯卧超人式", "腹部与骨盆保持支撑，胸廓和伸展的四肢适度抬起，再受控降低。", phase => {
  const a = cycle(phase), extension = .04 + .56 * a, angle = pronePitch(extension), up = v(0, Math.sin(angle), Math.cos(angle));
  const pose = floorBody(v(0, .1161, 0), up);
  applyTorsoCurve(pose, { pelvisUp: up, flexion: -extension });
  const end = torsoFrameAt(pose, 1);
  for (const [side, sign] of SIDES) {
    const legAngle = .01 + .21 * a;
    straightLeg(pose, side, v(0, Math.sin(legAngle), -Math.cos(legAngle)), v(0, Math.cos(legAngle), Math.sin(legAngle)));
    const wrist = add(add(pose.joints[`${side}Shoulder`], mul(end.up, .571)), v(sign * .065, 0, 0));
    coreHand(pose, side, wrist, v(sign, .2, 0), end.up, mul(end.front, -1));
  }
  pose.camera = { yaw: 65, pitch: 20, viewBox: "-40 125 445 225" };
  pose.groundContacts = [v(-.22, 0, 0), v(.22, 0, 0), v(-.25, 0, .24), v(.25, 0, .24)];
  return pose;
}, stages("俯卧伸展", "胸与四肢适度抬起", "腹部稳定支撑"), 3600);

export const extensionCoreStudies = [superman] as const;
