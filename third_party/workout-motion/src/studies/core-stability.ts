import { coreStudy as study } from "./core-common.js";
import { add, mul, v } from "./rig.js";
import { cycle, SIDES, stages, X, Y, Z } from "./expansion-common.js";
import { floorBody, foot, plankPose } from "./bodyweight-common.js";
import { coreHand, straightLeg, supineCore } from "./core-common.js";
import { applyTorsoCurve, torsoFrameAt } from "./torso-curve.js";
import { sagittalLegFloor } from "./floor-contact.js";
import { grip, rod, roller } from "./machine-common.js";

export const forearmPlank = study("forearm-plank", "Forearm Plank", "前臂平板支撑", "前臂与前脚掌固定支撑，胸廓、骨盆和双腿保持直线。", () => {
  const pose = plankPose(.361), j = pose.joints;
  for (const [side] of SIDES) {
    const shoulder = j[`${side}Shoulder`], elbow = add(shoulder, v(0, -.305, 0)), wrist = add(elbow, v(0, 0, .285));
    j[`${side}Elbow`] = elbow; j[`${side}Wrist`] = wrist;
    pose.handContacts![side] = { center: add(wrist, v(0, -.042, .050)), forward: Z, normal: Y };
  }
  pose.groundContacts = [v(-.29, 0, .61), v(.29, 0, .61), v(-.19, 0, -.83), v(.19, 0, -.83)];
  return pose;
}, [{ phase: 0, label: "前臂与前脚掌支撑" }], 4200, true);

export const hollowBodyHold = study("hollow-body-hold", "Hollow Body Hold", "船式空心支撑", "腰背稳定贴近地面，肩胛与伸直的双腿离地，双臂延伸过头。", () => {
  const pose = supineCore(), theta = -.20691745770;
  applyTorsoCurve(pose, { pelvisUp: v(0, Math.sin(theta), -Math.cos(theta)), flexion: .75 });
  const end = torsoFrameAt(pose, 1);
  for (const [side, sign] of SIDES) {
    straightLeg(pose, side, v(0, .28, Math.sqrt(1 - .28 ** 2)));
    const wrist = add(add(pose.joints[`${side}Shoulder`], mul(end.up, .572)), v(sign * .065, 0, 0));
    coreHand(pose, side, wrist, v(sign, .2, 0), end.up, end.front);
  }
  return pose;
}, [{ phase: 0, label: "腰背固定、四肢伸展保持" }], 4200, true);

export const deadBug = study("dead-bug", "Dead Bug", "死虫式", "腰背保持稳定，对侧手脚缓慢伸展并回到起点，再交替另一侧。", phase => {
  const t = ((phase % 1) + 1) % 1, a = cycle((t % .5) * 2), active = t < .5 ? "left" : "right";
  const pose = supineCore(), j = pose.joints;
  for (const [side, sign] of SIDES) {
    const legAmount = side === active ? a : 0, armAmount = side !== active ? a : 0;
    const thighAngle = 1.32 * legAmount, thigh = v(0, Math.cos(thighAngle), Math.sin(thighAngle));
    const knee = add(j[`${side}Hip`], mul(thigh, .445));
    const shinAngle = .18 * legAmount, shin = v(0, Math.sin(shinAngle), Math.cos(shinAngle));
    j[`${side}Knee`] = knee;
    const ankle = add(knee, mul(shin, .425));
    // Both segments remain anatomical lengths as the working knee opens.
    j[`${side}Ankle`] = ankle; j[`${side}Toe`] = add(ankle, v(0, .17, .045));
    (pose.footFrames ??= {})[side] = { forward: Y, normal: v(0, 0, -1) };
    const armAngle = 1.22 * armAmount, direction = v(0, Math.cos(armAngle), -Math.sin(armAngle));
    const wrist = add(j[`${side}Shoulder`], mul(direction, .585));
    coreHand(pose, side, wrist, v(sign, 0, 0), direction, v(sign, 0, 0));
  }
  return pose;
}, [{ phase: 0, label: "手臂上举、屈髋屈膝" }, { phase: .22, label: "左腿与右臂伸展" }, { phase: .5, label: "收回起始位" }, { phase: .72, label: "右腿与左臂伸展" }], 6200);

export const abWheelRollout = study("ab-wheel-rollout", "Kneeling Ab Wheel Rollout", "跪姿健腹轮", "双膝支撑，双手始终握住轮轴；身体伸展时滚轮向前，保持腰背稳定后收回。", phase => {
  const a = cycle(phase), thighAngle = .15 + .97 * a, torsoAngle = .98 + .36 * a;
  const thigh = v(0, Math.cos(thighAngle), Math.sin(thighAngle)), up = v(0, Math.cos(torsoAngle), Math.sin(torsoAngle));
  const shin = v(0, .21, -Math.sqrt(.425 ** 2 - .21 ** 2));
  const kneeY = .0001 - sagittalLegFloor(mul(thigh, .445), v(0, 0, 0), shin);
  const kneeCenter = v(0, kneeY, -.30), pose = floorBody(add(kneeCenter, mul(thigh, .445)), up), j = pose.joints;
  const reach2 = .305 ** 2 + .335 ** 2 - 2 * .305 * .335 * Math.cos(170 * Math.PI / 180);
  const rollerZ = j.leftShoulder.z + Math.sqrt(reach2 - (j.leftShoulder.y - .11) ** 2 - .03 ** 2);
  for (const [side, sign] of SIDES) {
    const knee = add(kneeCenter, v(sign * .10, 0, 0)); j[`${side}Knee`] = knee;
    foot(pose, side, add(knee, shin), v(0, -.3, -Math.sqrt(.91)), v(0, Math.sqrt(.91), -.3));
    grip(pose, side, v(sign * .17, .11, rollerZ), X, v(sign * .3, -.3, .3));
  }
  pose.apparatus = { rollers: [roller("ab-wheel", v(0, .11, rollerZ), .10, .11)], rods: [rod("wheel-handle", v(-.25, .11, rollerZ), v(.25, .11, rollerZ), .016)] };
  pose.groundContacts = [v(-.17, 0, -.30), v(.17, 0, -.30), v(0, 0, rollerZ)];
  pose.camera = { yaw: 67, pitch: 19, viewBox: "-35 120 435 235" };
  return pose;
}, stages("双膝支撑握轮", "滚轮向前伸展", "身体保持稳定长线"), 4700);

export const stabilityCoreStudies = [forearmPlank, hollowBodyHold, deadBug, abWheelRollout] as const;
