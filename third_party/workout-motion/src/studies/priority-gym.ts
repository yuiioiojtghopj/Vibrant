import { routeStation } from './cable-common.js';
import { add, BODY, cross, dot, length, mul, sub, unit, v } from "./rig.js";
import type { StudyPose } from "./rig.js";
import { arm, body, cycle, neutralPairWeights, SIDES, stages, standing, study, X, Y, Z } from "./expansion-common.js";
import { grip, pad, rod } from "./machine-common.js";
import { foot, forefootFrame, legTo, supportHand } from "./bodyweight-common.js";
import { cleanChannel } from "./clean.js";
import { sagittalLegFloor } from "./floor-contact.js";
import { attachCableHandle, cableStation, idleArm } from "./cable-common.js";
import { TORSO_SECTIONS } from "./torso-curve.js";

/** A long shaft must clear the wrist and forearm, not merely pass through the
 * palm center. Smoothly cap its forearm alignment while preserving both bones
 * and a fixed outward elbow branch throughout the repetition. */
function clearShaftGrip(pose: StudyPose, side: "left" | "right", cap: number): void {
  const j = pose.joints, hold = pose.handholds![side]!, axis = unit(hold.axis), delta = sub(hold.center, j[`${side}Shoulder`]);
  const reachLength = BODY.forearm + .05, k = (dot(delta, delta) + reachLength ** 2 - BODY.upperArm ** 2) / (2 * reachLength);
  const projection = sub(delta, mul(axis, dot(delta, axis))), oldDot = dot(unit(sub(j[`${side}Wrist`], j[`${side}Elbow`])), axis), width = .05;
  const along = oldDot <= cap - width ? oldDot : oldDot >= cap + width ? cap : cap - (cap + width - oldDot) ** 2 / (4 * width);
  const radial = Math.sqrt(1 - along ** 2), q = (k - along * dot(delta, axis)) / (radial * length(projection));
  if (Math.abs(q) > 1 + 1e-8) throw new RangeError("Shaft clearance target exceeds the arm chain");
  const base = add(mul(axis, along), mul(unit(projection), radial * q)), shift = mul(unit(cross(axis, projection)), radial * Math.sqrt(Math.max(0, 1 - q ** 2)));
  const reach = side === "right" ? sub(base, shift) : add(base, shift);
  j[`${side}Elbow`] = sub(hold.center, mul(reach, reachLength));
  j[`${side}Wrist`] = sub(hold.center, mul(reach, .05));
}

/** Low neutral handles: the rigid hexagon surrounds the planted feet; there
 * is no straight shaft through the shins. Both sleeve stacks travel with it. */
export const trapBarDeadliftStudy = study("trap-bar-deadlift", "Trap Bar Deadlift", "六角杠硬拉", "站在六角框内中立握低把手，双脚固定，屈髋屈膝起拉并受控还地", phase => {
  const a = cycle(phase), lean = .68 * (1 - a) + .025 * a;
  const barY = .225 + .578 * a, up = v(0, Math.cos(lean), Math.sin(lean));
  const shoulderY = barY + .05 + Math.sqrt(.589 ** 2 - .17 ** 2);
  const hips = sub(v(0, shoulderY, 0), mul(up, BODY.torso));
  const pose: StudyPose = { joints: body(hips, up, [v(-.17, .07, 0), v(.17, .07, 0)]), feet: "air", exactSurfaceContours: true,
    shorts: { hipFlexion: true, anchoredWaist: true }, localOcclusion: { hips: true, handheld: true }, surfaceFeet: true,
    apparatus: { rods: [] }, camera: { yaw: 49, pitch: 11, viewBox: "-5 5 370 350" } };
  const corners = [v(-.50, barY, 0), v(-.29, barY, -.39), v(.29, barY, -.39), v(.50, barY, 0), v(.29, barY, .39), v(-.29, barY, .39)];
  pose.apparatus!.rods = corners.map((point, i) => rod(`hex-${i}`, point, corners[(i + 1) % corners.length], .017));
  for (const [side, sign] of SIDES) {
    const center = v(sign * .37, barY, 0);
    grip(pose, side, center, Z, v(sign * .1, 0, -1));
    const reach = unit(sub(pose.joints[`${side}Wrist`], pose.joints[`${side}Elbow`]));
    pose.handholds![side]!.palmNormal = mul(unit(cross(Z, reach)), -sign);
    pose.apparatus!.rods = [...pose.apparatus!.rods!,
      rod(`${side}-handle`, add(center, v(0, 0, -.13)), add(center, v(0, 0, .13)), .013),
      rod(`${side}-handle-back`, v(sign * .43, barY, -.13), v(sign * .37, barY, -.13), .014),
      rod(`${side}-handle-front`, v(sign * .43, barY, .13), v(sign * .37, barY, .13), .014),
      rod(`${side}-sleeve`, v(sign * .50, barY, 0), v(sign * .86, barY, 0), .023)];
  }
  pose.dumbbells = SIDES.map(([side, sign]) => ({ id: `load-${side}`, center: v(sign * .67, barY, 0), axis: X, halfLength: .032, plateRadius: .225 }));
  pose.groundContacts = [v(-.17, 0, .02), v(.17, 0, .02)];
  return pose;
}, stages("片组触地", "蹬地伸髋", "站直锁定"), 4200);

export const chestSupportedDumbbellRowStudy = study("chest-supported-dumbbell-row", "Chest-supported Dumbbell Row", "胸托哑铃划船", "胸部持续贴住45°斜垫，双脚落地，中立握从悬垂拉向下肋后还原", phase => {
  const a = cycle(phase), up = v(0, Math.SQRT1_2, Math.SQRT1_2), front = v(0, -Math.SQRT1_2, Math.SQRT1_2), hips = v(0, .83, -.20);
  const center = add(add(hips, mul(up, .275)), mul(front, .1265));
  const pose: StudyPose = { joints: body(hips, up, [v(-.24, .07, -.43), v(.24, .07, -.43)]), feet: "air", exactSurfaceContours: true,
    shorts: { hipFlexion: true, anchoredWaist: true }, localOcclusion: { hips: true, handheld: true, elbows: true }, surfaceFeet: true,
    apparatus: { pads: [pad("incline-chest-pad", center, up, .49, .30, mul(front, -1))], rods: [
      rod("bench-base", v(0, .025, -.57), v(0, .025, .49), .024),
      rod("bench-support", v(0, .025, .10), add(center, mul(front, .065)), .023),
      rod("bench-foot-back", v(-.37, .025, -.52), v(.37, .025, -.52), .024),
      rod("bench-foot-front", v(-.37, .025, .44), v(.37, .025, .44), .024),
    ] }, camera: { yaw: 65, pitch: 13, viewBox: "0 70 360 285" } };
  for (const [side, sign] of SIDES) {
    const shoulder = pose.joints[`${side}Shoulder`];
    arm(pose.joints, side, add(shoulder, v(sign * .135, -.57 + .34 * a, .02 - .25 * a)), v(sign * .40, -.4, -1));
  }
  return neutralPairWeights(pose);
}, stages("胸贴斜垫悬臂", "肘向后拉", "双铃靠近下肋"), 3900);

export const tBarRowStudy = study("t-bar-row", "T-bar Row", "T杠划船", "跨站固定一端的杠杆，中立握V柄，保持髋铰链并将握柄拉向下肋", phase => {
  const a = cycle(phase), angle = .24 + .24 * a, shaft = v(0, Math.sin(angle), Math.cos(angle)), radial = v(0, Math.cos(angle), -Math.sin(angle));
  const pivot = v(0, .075, -1.05), tip = add(pivot, mul(shaft, 1.85)), socket = add(pivot, mul(shaft, 1.50));
  const pose: StudyPose = { joints: body(v(0, .80, -.38), v(0, Math.cos(1), Math.sin(1)), [v(-.26, .07, -.12), v(.26, .07, -.12)]), feet: "air", exactSurfaceContours: true,
    shorts: { hipFlexion: true, anchoredWaist: true }, localOcclusion: { hips: true, elbows: true, handheld: true }, surfaceFeet: true,
    apparatus: { rods: [rod("landmine-base", v(-.17, .025, -1.05), v(.17, .025, -1.05), .024), rod("landmine-post", v(0, .025, -1.05), pivot, .025), rod("t-bar-shaft", pivot, tip, .016)], rollers: [{ id: "pivot", center: pivot, axis: X, length: .10, radius: .034 }] },
    dumbbells: [{ id: "t-bar-load", center: add(pivot, mul(shaft, 1.73)), axis: shaft, halfLength: .022, plateRadius: .165 }],
    camera: { yaw: 61, pitch: 14, viewBox: "-10 65 395 290" } };
  for (const [side, sign] of SIDES) {
    const center = add(add(socket, mul(radial, .13)), v(sign * .19, 0, 0));
    grip(pose, side, center, shaft, v(sign * .6, -.2, -1));
    clearShaftGrip(pose, side, .65);
    const reach = unit(sub(pose.joints[`${side}Wrist`], pose.joints[`${side}Elbow`]));
    pose.handholds![side]!.palmNormal = mul(unit(cross(shaft, reach)), -sign);
    pose.apparatus!.rods = [...pose.apparatus!.rods!, rod(`${side}-v-branch`, socket, add(center, mul(shaft, -.09)), .014), rod(`${side}-v-grip`, add(center, mul(shaft, -.09)), add(center, mul(shaft, .09)), .013)];
  }
  return pose;
}, stages("髋铰链伸臂", "屈肘拉起", "握柄到下肋前"), 3900);

const lungeTravel = cleanChannel([[0, 0], [.38, 0], [.72, .48], [1, 1]]);
const lungeHeight = cleanChannel([[0, .70], [.27, .54], [.48, .64], [.75, .87], [1, .70]]);
const lungeRearPitch = cleanChannel([[0, 0], [.27, -1.0], [.48, -1.0], [1, 0]]);
const lungeSwing = cleanChannel([[0, 0], [.48, 0], [1, 1]]);
const lungeLift = cleanChannel([[0, 0], [.48, 0], [.72, .14], [1, 0]]);

/** One cycle advances 1.30 m in world space. The follow camera advances only
 * as weight transfers, while the front full sole and rear forefoot stay planted. */
export const walkingDumbbellLungeStudy = study("walking-dumbbell-lunge", "Walking Dumbbell Lunge", "哑铃步行弓步", "体侧持铃，跨稳后下沉，再以前腿起身连续换腿；镜头随行，支撑脚不滑动", phase => {
  const t = phase - Math.floor(phase), half = Math.floor(t * 2), u = t * 2 - half;
  const travel = .65 * lungeTravel(u), pitch = lungeRearPitch(u), swing = lungeSwing(u);
  const forward = v(0, Math.sin(pitch), Math.cos(pitch)), normal = v(0, Math.cos(pitch), -Math.sin(pitch));
  const rearBall = v(0, lungeLift(u), -.46 + 1.30 * swing - travel);
  const rearAnkle = add(sub(rearBall, mul(forward, .19)), mul(normal, .07));
  const frontSide = half === 0 ? "left" : "right";
  const ankles = SIDES.map(([side, sign]) => side === frontSide ? v(sign * .14, .07, -travel) : add(rearAnkle, v(sign * .14, 0, 0))) as [ReturnType<typeof v>, ReturnType<typeof v>];
  const hips = v((half === 0 ? -1 : 1) * .145 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - .30) / .70))) ** 2, lungeHeight(u), -.22), up = v(0, Math.cos(.10), Math.sin(.10));
  const pose: StudyPose = { joints: body(hips, up, ankles), feet: "air", shorts: { hipFlexion: true, anchoredWaist: true }, localOcclusion: { hips: true, handheld: true }, surfaceFeet: true, exactSurfaceContours: true,
    camera: { yaw: 66, pitch: 10, viewBox: "-15 10 400 345" } };
  for (const [side, sign] of SIDES) {
    foot(pose, side, ankles[sign === -1 ? 0 : 1], side === frontSide ? Z : forward, side === frontSide ? v(0, 1, 0) : normal);
    arm(pose.joints, side, add(pose.joints[`${side}Shoulder`], v(sign * .13, -.568, .02)), v(sign, -.4, .2));
  }
  return neutralPairWeights(pose);
}, [{ phase: 0, label: "左脚在前跨稳" }, { phase: .135, label: "双膝下沉" }, { phase: .375, label: "前腿起身、后腿前移" }, { phase: .50, label: "右脚在前跨稳" }, { phase: .635, label: "换侧下沉" }, { phase: .875, label: "连续迈步" }], 6200);

function halfKneelingSupport() {
  const frame = forefootFrame();
  let low = .02, high = .09;
  for (let i = 0; i < 24; i++) {
    const y = (low + high) / 2, knee = v(.10, y, 0), hip = add(knee, v(0, BODY.thigh, 0));
    const ankle = v(.10, frame.height, -Math.sqrt(BODY.shin ** 2 - (frame.height - y) ** 2));
    if (sagittalLegFloor(hip, knee, ankle) < .0001) low = y; else high = y;
  }
  const y = (low + high) / 2;
  return { frame, knee: v(.10, y, 0), hips: v(0, y + BODY.thigh, 0), ankle: v(.10, frame.height, -Math.sqrt(BODY.shin ** 2 - (frame.height - y) ** 2)) };
}
const kneelingSupport = halfKneelingSupport();

export const halfKneelingLandminePressStudy = study("half-kneeling-landmine-press", "Half-kneeling Landmine Press", "半跪姿地雷杆推举", "左脚踩稳、右膝与后脚尖固定，右手沿固定杠杆弧线从肩前向上推，躯干不后仰", phase => {
  const a = cycle(phase), angle = .765 + .26 * a, shaft = v(0, Math.sin(angle), -Math.cos(angle)), pivot = v(.26, .025, 1.30), tip = add(pivot, mul(shaft, 1.60));
  const { hips, knee, ankle, frame } = kneelingSupport;
  const pose: StudyPose = { joints: body(hips, v(0, 1, 0), [v(-.10, .07, .45), ankle]), feet: "air", shorts: { hipFlexion: true, anchoredWaist: true }, exactSurfaceContours: true,
    localOcclusion: { hips: true, handheld: true, elbows: true }, surfaceFeet: true,
    landmine: { pivot, tip, plateRadius: .14, hand: "right" }, camera: { yaw: 58, pitch: 10, viewBox: "-65 65 455 290" } };
  pose.joints.rightKnee = knee;
  foot(pose, "right", ankle, frame.forward, frame.normal);
  legTo(pose, "left", v(-.10, .07, .45), Z);
  grip(pose, "right", add(tip, mul(shaft, -.065)), shaft, v(.12, -1, -.25));
  clearShaftGrip(pose, "right", .50);
  const reach = unit(sub(pose.joints.rightWrist, pose.joints.rightElbow));
  pose.handholds!.right!.palmNormal = mul(unit(cross(shaft, reach)), -1);
  arm(pose.joints, "left", v(-.27, hips.y - .015, .14), v(-.8, -.4, 0));
  pose.groundContacts = [v(-.18, 0, .48), v(.18, 0, 0)];
  return pose;
}, stages("半跪肩前握杠", "沿弧线推起", "伸臂不耸肩"), 4100);

export const cableShoulderExternalRotationStudy = study("cable-shoulder-external-rotation", "Cable Shoulder External Rotation", "绳索肩外旋", "右上臂贴近体侧、屈肘90°，只让前臂绕上臂向外旋转，躯干和肘位保持稳定", phase => {
  const a = cycle(phase), angle = -.80 + 1.55 * a;
  const pose: StudyPose = { joints: standing(), feet: "air", surfaceFeet: true, exactSurfaceContours: true, localOcclusion: { hips: true, elbows: true, handheld: true },
    camera: { yaw: 24, pitch: 10, viewBox: "-95 10 460 345" } };
  const j = pose.joints, upper = v(.04, -Math.sqrt(BODY.upperArm ** 2 - .04 ** 2 - .01 ** 2), .01);
  j.rightElbow = add(j.rightShoulder, upper);
  const axis = unit(upper), forward = unit(sub(Z, mul(axis, dot(Z, axis)))), outward = unit(cross(forward, axis));
  const reach = add(mul(forward, Math.cos(angle)), mul(outward, Math.sin(angle)));
  j.rightWrist = add(j.rightElbow, mul(reach, BODY.forearm));
  idleArm(pose, "left");
  const anchor = v(-.95, j.rightElbow.y, .25);
  cableStation(pose, "rotation", anchor, 1.68);
  attachCableHandle(pose, "right", anchor, Y, .075);
  pose.handholds!.right!.palmNormal = unit(cross(pose.handholds!.right!.axis, reach));
  return routeStation(pose);
}, stages("上臂贴体、前臂向内", "保持肘位向外旋", "外旋后停稳"), 4300);

export const scapularPullUpStudy = study("scapular-pull-up", "Scapular Pull-up", "肩胛引体", "直臂悬垂，肩胛下沉使胸廓小幅上升，肘角与握点不变后缓慢回到悬垂", phase => {
  const a = cycle(phase), armRise = Math.sqrt((BODY.upperArm + BODY.forearm + .05) ** 2 - .10 ** 2);
  const shoulderY = 2.20 - armRise, thorax = v(0, shoulderY - .042 + .075 * a, 0), hips = sub(thorax, v(0, BODY.torso, 0));
  const pose: StudyPose = { joints: body(hips, Y, [add(hips, v(-.10, -.868, 0)), add(hips, v(.10, -.868, 0))]), torsoShoulders: thorax, torsoCurve: { pelvisUp: Y, flexion: 0 }, feet: "air", surfaceFeet: true,
    shorts: { anchoredWaist: true }, localOcclusion: { hips: true, shoulders: true, handheld: true },
    bar: { center: v(0, 2.20, 0), halfLength: .66, plateRadius: 0, support: "hands", kind: "pull-up-bar", grip: "pronated" },
    apparatus: { rods: [rod("pull-up-left-post", v(-.65, .025, 0), v(-.65, 2.20, 0), .024), rod("pull-up-right-post", v(.65, .025, 0), v(.65, 2.20, 0), .024), rod("pull-up-left-base", v(-.65, .025, -.30), v(-.65, .025, .30), .025), rod("pull-up-right-base", v(.65, .025, -.30), v(.65, .025, .30), .025)] },
    camera: { yaw: 30, pitch: 8, viewBox: "-20 -50 400 410" } };
  for (const [side, sign] of SIDES) {
    const shoulder = v(sign * .20, shoulderY, 0), center = v(sign * .30, 2.20, 0), reach = unit(sub(center, shoulder));
    pose.joints[`${side}Shoulder`] = shoulder;
    pose.joints[`${side}Elbow`] = add(shoulder, mul(reach, BODY.upperArm));
    pose.joints[`${side}Wrist`] = add(shoulder, mul(reach, BODY.upperArm + BODY.forearm));
    const palmNormal = unit(cross(X, reach));
    (pose.handholds ??= {})[side] = {
      center, axis: X, grip: "pronated", palmNormal,
      thumb: mul(unit(cross(palmNormal, reach)), sign),
    };
  }
  return pose;
}, stages("直臂自然悬垂", "肩胛下沉、胸廓上提", "直肘主动悬垂"), 3700);

export const scapularPushUpStudy = study("scapular-push-up", "Scapular Push-up", "肩胛俯卧撑", "保持高平板、直肘和固定掌面，肩胛后收时胸廓下沉，再主动推地让肩胛前伸", phase => {
  const a = cycle(phase), frame = forefootFrame(), ankleCenter = v(0, frame.height, -.77), thoraxY = .590 + .075 * a;
  const rise = thoraxY - ankleCenter.y, up = v(0, rise / 1.358, Math.sqrt(1 - (rise / 1.358) ** 2)), hips = add(ankleCenter, mul(up, .868)), thorax = add(hips, mul(up, BODY.torso));
  const pose: StudyPose = { joints: body(hips, up, [add(ankleCenter, v(-.10, 0, 0)), add(ankleCenter, v(.10, 0, 0))], v(0, -1, 0)), torsoShoulders: thorax, torsoCurve: { pelvisUp: up, flexion: 0 }, feet: "air", surfaceFeet: true, exactSurfaceContours: true,
    shorts: { hipFlexion: true, anchoredWaist: true }, localOcclusion: { hips: true, shoulders: true, elbows: true },
    camera: { yaw: 66, pitch: 19, viewBox: "-30 150 405 205" } };
  for (const [side, sign] of SIDES) {
    foot(pose, side, add(ankleCenter, v(sign * .10, 0, 0)), frame.forward, frame.normal);
    const wrist = v(sign * .24, .038, .49), shoulder = v(sign * .20, .038 + Math.sqrt(.590 ** 2 - .04 ** 2), .49), reach = unit(sub(wrist, shoulder));
    pose.joints[`${side}Shoulder`] = shoulder;
    pose.joints[`${side}Elbow`] = add(shoulder, mul(reach, BODY.upperArm));
    pose.joints[`${side}Wrist`] = wrist;
    (pose.handContacts ??= {})[side] = { center: v(sign * .24, .014, .54), forward: Z, normal: Y };
  }
  pose.groundContacts = [v(-.32, 0, .54), v(.32, 0, .54), v(-.17, 0, -.68), v(.17, 0, -.68)];
  return pose;
}, stages("直肘、胸廓下沉", "掌面推地、肩胛前伸", "上背抬高保持平板"), 3700);

export const tibialisRaiseStudy = study("tibialis-raise", "Tibialis Raise", "胫骨前肌提脚", "背部靠墙、双脚放在身体前方，脚跟固定着地，双脚尖向胫骨抬起后缓慢放回", phase => {
  const a = cycle(phase), pitch = .46 * a, forward = v(0, Math.sin(pitch), Math.cos(pitch)), normal = v(0, Math.cos(pitch), -Math.sin(pitch));
  const ankle = add(add(v(0, 0, .31), mul(forward, .065)), mul(normal, .07));
  const pose: StudyPose = { joints: body(v(0, .845, 0), Y, [add(ankle, v(-.16, 0, 0)), add(ankle, v(.16, 0, 0))]), feet: "air", surfaceFeet: true, exactSurfaceContours: true,
    shorts: { hipFlexion: true, anchoredWaist: true }, localOcclusion: { hips: true },
    apparatus: { pads: [{ ...pad("wall", v(0, .84, -.125), Y, 1.68, .85, Z, X, .025), backdrop: true }] },
    camera: { yaw: 65, pitch: 10, viewBox: "10 20 345 335" } };
  for (const [side, sign] of SIDES) {
    foot(pose, side, add(ankle, v(sign * .16, 0, 0)), forward, normal);
    arm(pose.joints, side, add(pose.joints[`${side}Shoulder`], v(sign * .10, -.57, .02)), v(sign, -.4, .1));
  }
  pose.groundContacts = [v(-.24, 0, .31), v(.24, 0, .31)];
  return pose;
}, stages("靠墙、脚跟踩稳", "只抬前脚掌", "脚尖抬高、脚跟不移"), 3500);

export const slidingLegCurlStudy = study("sliding-leg-curl", "Sliding Leg Curl", "滑垫腿弯举", "肩背与掌面支撑，脚跟压住滑垫；保持肩髋膝成线，屈膝拉回脚跟，再控速伸膝滑远", phase => {
  const a = cycle(phase), angle = .06 + .40 * a, up = v(0, -Math.sin(angle), -Math.cos(angle));
  const hipY = Math.max(...TORSO_SECTIONS.map(([t, , depth]) => t * BODY.torso * Math.sin(angle) + depth * Math.cos(angle)));
  const hips = v(0, hipY, -.50 + BODY.torso * Math.cos(angle)), pitch = .55, forward = v(0, Math.sin(pitch), Math.cos(pitch)), normal = v(0, Math.cos(pitch), -Math.sin(pitch));
  const ankleY = .016 + .065 * forward.y + .07 * normal.y, knee = add(hips, mul(up, -BODY.thigh));
  const ankleZ = knee.z + Math.sqrt(BODY.shin ** 2 - (knee.y - ankleY) ** 2 - .04 ** 2);
  const ankles = [v(-.14, ankleY, ankleZ), v(.14, ankleY, ankleZ)] as const;
  const pose: StudyPose = { joints: body(hips, up, ankles, Y), torsoCurve: { pelvisUp: up, flexion: 0 }, feet: "air", surfaceFeet: true, exactSurfaceContours: true, shorts: { hipFlexion: true, anchoredWaist: true }, localOcclusion: { hips: true, elbows: true },
    apparatus: { pads: [] }, camera: { yaw: 112, pitch: 21, viewBox: "-25 150 405 205" } };
  const j = pose.joints, shoulders = mul(add(j.leftShoulder, j.rightShoulder), .5), rise = .1151 - shoulders.y;
  j.neck = add(shoulders, v(0, rise, -Math.sqrt(.115 ** 2 - rise ** 2)));
  j.head = add(j.neck, v(0, -.017, -Math.sqrt(.120 ** 2 - .017 ** 2)));
  for (const [side, sign] of SIDES) {
    j[`${side}Knee`] = add(j[`${side}Hip`], mul(up, -BODY.thigh));
    foot(pose, side, ankles[sign === -1 ? 0 : 1], forward, normal);
    const heel = sub(sub(j[`${side}Ankle`], mul(forward, .065)), mul(normal, .07));
    pose.apparatus!.pads = [...pose.apparatus!.pads!, pad(`${side}-slider`, add(heel, v(0, 0, .025)), Z, .23, .18, Y, X, .016)];
    supportHand(pose, side, v(sign * .29, 0, -.03), v(sign, .25, .2));
  }
  pose.groundContacts = [v(-.23, 0, -.50), v(.23, 0, -.50), v(-.24, 0, ankleZ), v(.24, 0, ankleZ)];
  return pose;
}, stages("脚跟滑远、髋部悬起", "屈膝拉回双滑垫", "肩髋膝成线的顶点"), 4600);

export const priorityGymStudies = [trapBarDeadliftStudy, chestSupportedDumbbellRowStudy, tBarRowStudy, walkingDumbbellLungeStudy, halfKneelingLandminePressStudy, cableShoulderExternalRotationStudy, scapularPullUpStudy, scapularPushUpStudy, tibialisRaiseStudy, slidingLegCurlStudy] as const;
