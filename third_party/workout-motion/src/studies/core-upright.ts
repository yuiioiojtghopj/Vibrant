import { coreStudy as study } from "./core-common.js";
import { add, cross, mul, sub, v } from "./rig.js";
import type { StudyPose } from "./rig.js";
import { cycle, dumbbell, hold, SIDES, stages, standing, X, Y, Z } from "./expansion-common.js";
import { floorBody, foot, legTo, supportHand } from "./bodyweight-common.js";
import { coreHand, moveTorso } from "./core-common.js";
import { applyTorsoCurve, torsoFrameAt } from "./torso-curve.js";
import { garmentGeometry } from "./shorts.js";
import { grip } from "./machine-common.js";
import { sagittalLegFloor } from "./floor-contact.js";

export const hangingKneeRaise = study("hanging-knee-raise", "Hanging Knee Raise", "悬垂提膝", "双手固定握杆，骨盆下方双腿受控收膝并落回，身体不前后摆动。", phase => {
  const pose = floorBody(v(0, 1.13, 0), Y), j = pose.joints, a = cycle(phase), angle = 1.85 * a, curl = .35 * a * a;
  const shoulders = mul(add(j.leftShoulder, j.rightShoulder), .5);
  applyTorsoCurve(pose, { pelvisUp: v(0, Math.cos(curl), -Math.sin(curl)), flexion: curl });
  moveTorso(pose, sub(shoulders, torsoFrameAt(pose, 1).center));
  for (const [side, sign] of SIDES) {
    grip(pose, side, v(sign * .34, 2.21, .12), X, v(sign, -.25, -.3));
    pose.handholds![side]!.grip = "pronated";
    const knee = add(j[`${side}Hip`], v(0, -.445 * Math.cos(angle), .445 * Math.sin(angle)));
    j[`${side}Knee`] = knee;
    foot(pose, side, add(knee, v(0, -.425, 0)));
  }
  pose.bar = { center: v(0, 2.21, .12), halfLength: .64, plateRadius: 0, support: "hands", kind: "pull-up-bar", grip: "pronated", depthPolicy: "physical" };
  pose.camera = { yaw: 48, pitch: 10, viewBox: "-5 -20 375 380" };
  pose.groundContacts = [];
  return pose;
}, stages("固定握杆悬垂", "双膝向上收起", "骨盆后卷、膝高于髋"), 3400);

function garmentFloor(pose: StudyPose): number {
  const cloth = garmentGeometry(pose);
  return Math.min(...[...cloth.pelvis, ...cloth.legs.flatMap(leg => leg.rings)].map(r =>
    r.center.y - Math.hypot(r.rx * r.side.y, r.rz * r.front.y)));
}

/** A seated pelvis rolls on its clothing envelope. Its hands and feet are
 * solved after the support height, rather than translating planted contacts. */
function seatedCore(lean: number, twist: number, legs: (pose: StudyPose) => void, rollingThigh = false): StudyPose {
  const up = v(0, Math.sin(lean), -Math.cos(lean)), pose = floorBody(v(0, .15, .08), up);
  const position = (height: number) => {
    pose.joints.leftHip.y = height; pose.joints.rightHip.y = height;
    applyTorsoCurve(pose, { pelvisUp: up, flexion: .08, twist }); legs(pose);
  };
  let low = .04, high = .20;
  for (let i = 0; i < 24; i++) {
    const height = (low + high) / 2; position(height);
    const j = pose.joints, thighFloor = rollingThigh ? Math.min(...SIDES.map(([side]) => sagittalLegFloor(j[`${side}Hip`], j[`${side}Knee`], j[`${side}Ankle`]))) : Infinity;
    if (Math.min(garmentFloor(pose), thighFloor) < .0001) low = height; else high = height;
  }
  position((low + high) / 2);
  pose.camera = { yaw: 57, pitch: 20, viewBox: "-15 125 390 230" };
  return pose;
}

export const seatedKneeTuck = study("seated-knee-tuck", "Seated Knee Tuck", "坐姿收膝", "双掌在身后支撑，坐骨贴地；双腿收回时躯干略坐起，再一起伸展。", phase => {
  const a = cycle(phase), pose = seatedCore(.83 + .37 * a, 0, pose => {
    for (const [side] of SIDES) {
      const knee = add(pose.joints[`${side}Hip`], v(0, .445 * Math.sin(.12 + .94 * a), .445 * Math.cos(.12 + .94 * a)));
      pose.joints[`${side}Knee`] = knee;
      const shin = v(0, Math.sin(.08 - .90 * a), Math.cos(.08 - .90 * a)), normal = mul(shin, -1);
      foot(pose, side, add(knee, mul(shin, .425)), cross(X, normal), normal);
    }
  }, true);
  for (const [side, sign] of SIDES) supportHand(pose, side, v(sign * .32, 0, -.31), v(sign, -.2, -.4), v(0, 0, -1));
  pose.groundContacts = [v(-.32, 0, -.31), v(.32, 0, -.31), v(-.15, 0, .08), v(.15, 0, .08)];
  return pose;
}, stages("坐姿撑手、双腿伸展", "屈膝并稍坐起", "双膝收向胸前"), 3600);

export const russianTwist = study("russian-twist", "Seated Russian Twist", "坐姿俄罗斯转体", "屈膝双脚稳定接地，骨盆保持方向；胸廓带动双臂交替向左右转动。", phase => {
  const t = phase - Math.floor(phase);
  const twist = .68 * Math.sin(2 * Math.PI * t), pose = seatedCore(.96, twist, pose => {
    for (const [side, sign] of SIDES) legTo(pose, side, v(sign * .20, .07, .65), Y);
  }), end = torsoFrameAt(pose, 1);
  for (const [side, sign] of SIDES) {
    const wrist = add(add(add(end.center, mul(end.front, .35)), mul(end.up, -.13)), mul(end.side, sign * .075));
    coreHand(pose, side, wrist, add(mul(end.side, sign), mul(end.up, -.5)), end.front, end.up);
  }
  pose.groundContacts = [v(-.16, 0, .08), v(.16, 0, .08), v(-.27, 0, .67), v(.27, 0, .67)];
  return pose;
}, [{ phase: 0, label: "居中坐姿" }, { phase: .25, label: "向一侧转动胸廓" }, { phase: .5, label: "回到居中" }, { phase: .75, label: "转向另一侧" }], 4600);

export const dumbbellSideBend = study("dumbbell-side-bend", "Dumbbell Side Bend", "单手哑铃体侧屈", "右手持铃沿身体侧方下降，胸廓向负重侧侧屈后回正，双脚和骨盆保持稳定。", phase => {
  const pose: StudyPose = { joints: standing(), feet: "air", shorts: { hipFlexion: true }, anatomy: { surfaceArms: true } };
  applyTorsoCurve(pose, { pelvisUp: Y, flexion: 0, lateral: .50 * cycle(phase) });
  const end = torsoFrameAt(pose, 1), j = pose.joints;
  for (const [side, sign] of SIDES) {
    const shoulder = j[`${side}Shoulder`], wrist = side === "left" ? v(-.34,shoulder.y-.50,.08) : add(shoulder, v(sign * .10, -.575, 0));
    coreHand(pose, side, wrist, v(sign, -.3, -.3), v(0, -1, 0), Z);
  }
  const right = hold(j.rightElbow, j.rightWrist, Z);
  delete pose.handContacts!.right; pose.handholds = { right };
  pose.dumbbells = [dumbbell("right", right.center, right.axis, .07)];
  // Free hand remains beside the body with an explicit, continuous palm frame.
  pose.handContacts!.left!.normal = end.front;
  for (const [side] of SIDES) foot(pose, side, j[`${side}Ankle`]);
  pose.camera = { yaw: 24, pitch: 9, viewBox: "0 15 370 345" };
  return pose;
}, stages("直立单侧持铃", "向负重侧屈", "保持髋位后回正"), 3500);

export const uprightCoreStudies = [hangingKneeRaise, seatedKneeTuck, russianTwist, dumbbellSideBend] as const;
