import { add, bendJoint, blend, BODY, cross, dot, mul, sub, unit, v } from "./rig.js";
import type { JointName, StudyPose, Vec3 } from "./rig.js";
import { arm, cycle, SIDES, stages, study, X, Y, Z } from "./expansion-common.js";
import { bodyUp, foot, plankPose, quadrupedPose } from "./bodyweight-common.js";
import { rotateAbout, torsoFrameAt, torsoSurfaceLocal } from "./torso-curve.js";

const rotateX = (p: Vec3, angle: number) => v(p.x, p.y * Math.cos(angle) - p.z * Math.sin(angle), p.y * Math.sin(angle) + p.z * Math.cos(angle));
const rotateZ = (p: Vec3, angle: number) => v(p.x * Math.cos(angle) - p.y * Math.sin(angle), p.x * Math.sin(angle) + p.y * Math.cos(angle), p.z);
function alternate(phase: number) {
  const t = ((phase % 1) + 1) % 1;
  return { a: cycle((t % .5) * 2), side: t < .5 ? "left" as const : "right" as const };
}
const alternateStages = [
  { phase: 0, label: "稳定支撑" }, { phase: .22, label: "左侧动作" }, { phase: .50, label: "回到支撑" }, { phase: .72, label: "右侧动作" },
];

function liftHand(pose: StudyPose, side: "left" | "right", amount: number, targetWrist: Vec3, targetForward: Vec3, targetNormal: Vec3): void {
  const sign = side === "left" ? -1 : 1, start = pose.handContacts![side]!;
  const wrist = blend(pose.joints[`${side}Wrist`], targetWrist, amount);
  arm(pose.joints, side, wrist, blend(v(sign * .5, -.2, -.5), v(sign * .8, -.15, -.2), amount));
  const forward = unit(blend(start.forward, targetForward, amount)), candidate = blend(start.normal, targetNormal, amount);
  const normal = unit(sub(candidate, mul(forward, dot(candidate, forward))));
  pose.handContacts![side] = { center: add(add(wrist, mul(forward, .05)), mul(normal, -.024 * (1 - amount))), forward, normal };
}

export const birdDogStudy = study("bird-dog", "Bird Dog", "鸟狗式", "四点跪姿，对侧手臂与腿伸出后收回，再换另一侧；骨盆保持朝地", phase => {
  const { a, side } = alternate(phase), leg = side === "left" ? "right" : "left", pose = quadrupedPose(), j = pose.joints;
  const up = bodyUp(pose), normal = unit(cross(up, X));
  liftHand(pose, side, a, add(j[`${side}Shoulder`], mul(up, .575)), up, normal);
  const thigh = unit(blend(v(0, -1, 0), mul(up, -1), a)), shin = unit(blend(v(0, .10 / BODY.shin, -Math.sqrt(BODY.shin ** 2 - .10 ** 2) / BODY.shin), mul(up, -1), a * a));
  j[`${leg}Knee`] = add(j[`${leg}Hip`], mul(thigh, BODY.thigh));
  const startFrame = pose.footFrames![leg]!;
  foot(pose, leg, add(j[`${leg}Knee`], mul(shin, BODY.shin)), unit(blend(startFrame.forward, mul(up, -1), a)), unit(blend(startFrame.normal, normal, a)));
  pose.camera = { yaw: 68, pitch: 18, viewBox: "-10 135 390 220" }; return pose;
}, alternateStages, 6400);

export const mountainClimberStudy = study("mountain-climber", "Mountain Climber", "登山跑", "高位支撑，双手固定，左右膝交替向胸前收起；工作脚保持离地", phase => {
  const t = phase - Math.floor(phase), wave = Math.cos(2 * Math.PI * t), pose = plankPose(), j = pose.joints;
  for (const [side, sign] of SIDES) {
    // A short overlap of the two swing windows (about 70 ms) gives
    // the rear foot time to push off before the other forefoot lands.
    const drive = Math.max(0, (sign * wave + .10) / 1.10);
    const a = drive * drive;
    const ankle = add(blend(j[`${side}Ankle`], v(sign * .21, .115, -.04), a), v(0, .07 * Math.sin(Math.PI * a), 0));
    j[`${side}Knee`] = bendJoint(j[`${side}Hip`], ankle, BODY.thigh, BODY.shin, blend(v(0, -1, 0), v(sign * .6, -.2, .8), a));
    const pitch = -1.10 * (1 - a);
    foot(pose, side, ankle, v(0, Math.sin(pitch), Math.cos(pitch)), v(0, Math.cos(pitch), -Math.sin(pitch)));
  }
  return pose;
}, [{ phase: 0, label: "右膝前收、左腿后送" }, { phase: .25, label: "连续换腿" }, { phase: .5, label: "左膝前收、右腿后送" }, { phase: .75, label: "连续换腿" }], 2200);

export const donkeyKickStudy = study("donkey-kick", "Donkey Kick", "跪姿屈膝后抬腿", "双掌与左膝稳定支撑，右膝保持弯曲，从髋部向后上方抬腿再还原", phase => {
  const angle = 1.10 * cycle(phase), pose = quadrupedPose(), j = pose.joints;
  const thigh = rotateX(v(0, -1, 0), angle), shin = rotateX(v(0, .10 / BODY.shin, -Math.sqrt(BODY.shin ** 2 - .10 ** 2) / BODY.shin), angle), frame = pose.footFrames!.right!;
  j.rightKnee = add(j.rightHip, mul(thigh, BODY.thigh));
  foot(pose, "right", add(j.rightKnee, mul(shin, BODY.shin)), rotateX(frame.forward, angle), rotateX(frame.normal, angle));
  return pose;
}, stages("四点跪姿", "屈膝后抬", "骨盆保持稳定"), 3600);

export const fireHydrantStudy = study("fire-hydrant", "Fire Hydrant", "跪姿侧抬腿", "双掌与左膝支撑，右膝保持弯曲向侧方打开，躯干和骨盆不跟随翻转", phase => {
  const angle = 1.30 * cycle(phase), pose = quadrupedPose(), j = pose.joints;
  const thigh = rotateZ(v(0, -1, 0), angle), shin = rotateZ(v(0, .10 / BODY.shin, -Math.sqrt(BODY.shin ** 2 - .10 ** 2) / BODY.shin), angle), frame = pose.footFrames!.right!;
  j.rightKnee = add(j.rightHip, mul(thigh, BODY.thigh));
  foot(pose, "right", add(j.rightKnee, mul(shin, BODY.shin)), rotateZ(frame.forward, angle), rotateZ(frame.normal, angle));
  pose.camera = { yaw: 24, pitch: 23, viewBox: "5 145 370 210" }; return pose;
}, stages("四点跪姿", "屈膝向侧打开", "躯干保持朝地"), 3700);

export const plankShoulderTapStudy = study("plank-shoulder-tap", "Plank Shoulder Tap", "高平板交替摸肩", "双脚支撑，左右手交替离地触碰对侧肩部，另一只手持续撑地", phase => {
  const { a: progress, side } = alternate(phase), sign = side === "left" ? 1 : -1, pose = plankPose(), j = pose.joints;
  const transfer=Math.min(1,progress/.24), load=transfer*transfer*(3-2*transfer);
  const hand=Math.max(0,(progress-.24)/.76), a=hand*hand*(3-2*hand);
  const shift = sign * .145 * load;
  for (const key of ["head", "neck", "leftHip", "rightHip", "leftShoulder", "rightShoulder"] as const) {
    j[key] = add(j[key], v(shift, -.028 * load, -.017 * load));
  }
  for (const [limb, s] of SIDES) {
    j[`${limb}Knee`] = bendJoint(j[`${limb}Hip`], j[`${limb}Ankle`], BODY.thigh, BODY.shin, v(0,-1,0));
    if (limb !== side) arm(j, limb, j[`${limb}Wrist`], v(s * .8, .15, -.6));
  }
  const contact = torsoSurfaceLocal(pose, .93, sign * .065), targetFrame = torsoFrameAt(pose,.93);
  const p0 = pose.handContacts![side]!.center, p1 = v(-sign * .31, .16, .44), p2 = v(-sign * .05, .31, .32), p3 = add(contact.point, mul(contact.normal, .018)), u = 1 - a;
  const center = add(add(mul(p0, u ** 3), mul(p1, 3 * u * u * a)), add(mul(p2, 3 * u * a * a), mul(p3, a ** 3)));
  const axis = unit(cross(Y, contact.normal)), angle = Math.acos(Math.max(-1,Math.min(1,dot(Y,contact.normal))));
  const normal = rotateAbout(Y,axis,angle*a), desired = add(mul(targetFrame.side,sign*.13),mul(targetFrame.up,.95));
  const endDesired = unit(sub(desired,mul(contact.normal,dot(desired,contact.normal)))), endBase = rotateAbout(Z,axis,angle);
  const roll = Math.atan2(dot(contact.normal,cross(endBase,endDesired)),dot(endBase,endDesired));
  // Rotate the palm frame continuously; normalizing opposite finger vectors
  // would produce a rapid half-turn midway through the crossing gesture.
  const forward = rotateAbout(rotateAbout(Z,axis,angle*a),normal,roll*a), wrist = add(sub(center, mul(forward, .05)), mul(normal, .024));
  arm(j, side, wrist, blend(v(-sign * .8, .15, -.6), v(-sign * .5, -.8, -.2), a));
  pose.handContacts![side] = { center, forward, normal };
  return pose;
}, alternateStages, 5400);

export const sidePlankStudy = study("side-plank", "Side Plank", "侧平板支撑", "左前臂与双脚外侧稳定支撑，骨盆抬起，右臂向上伸展并保持", () => {
  const angle = .333, up = v(0, Math.sin(angle), Math.cos(angle)), side = v(0, Math.cos(angle), -Math.sin(angle));
  const leftShoulder = v(0, .056 + BODY.upperArm, .30), shoulders = add(leftShoulder, mul(side, BODY.shoulderHalf)), hips = sub(shoulders, mul(up, BODY.torso));
  const j = {} as Record<JointName, Vec3>;
  j.neck = add(shoulders, mul(up, .115)); j.head = add(shoulders, mul(up, .235));
  const pose: StudyPose = { joints: j, feet: "air", shorts: { hipFlexion: true }, anatomy: { surfaceArms: true }, camera: { yaw: 70, pitch: 17, viewBox: "-5 100 390 250" } };
  for (const [name, sign] of SIDES) {
    j[`${name}Shoulder`] = add(shoulders, mul(side, sign * BODY.shoulderHalf)); j[`${name}Hip`] = add(hips, mul(side, sign * BODY.hipHalf));
    const hip = j[`${name}Hip`], ankleY = name === "left" ? .053 : .159, ankle = v(0, ankleY, hip.z - Math.sqrt(.8698 ** 2 - (hip.y - ankleY) ** 2));
    j[`${name}Knee`] = bendJoint(hip, ankle, BODY.thigh, BODY.shin, X); foot(pose, name, ankle, X, Z);
  }
  const forearm = v(.85,0,-Math.sqrt(1-.85**2));
  j.leftElbow = v(0, .056, .30); j.leftWrist = add(j.leftElbow, mul(forearm, BODY.forearm));
  pose.handContacts = { left: { center: add(add(j.leftWrist,mul(forearm,.05)),v(0,-.042,0)), forward: forearm, normal: Y } };
  j.rightElbow = add(j.rightShoulder, mul(Y, BODY.upperArm)); j.rightWrist = add(j.rightElbow, mul(Y, BODY.forearm));
  pose.groundContacts = [v(0, 0, .30), v(.30, 0, .30), v(.10, 0, j.leftAnkle.z)]; return pose;
}, [{ phase: 0, label: "侧向支撑保持" }, { phase: .50, label: "骨盆保持抬高" }], 4200, true);

export const floorBodyweightStudies = [birdDogStudy, mountainClimberStudy, donkeyKickStudy, fireHydrantStudy, plankShoulderTapStudy, sidePlankStudy] as const;
