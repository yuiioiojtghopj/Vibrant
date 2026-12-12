import { routeStation } from './cable-common.js';
import { add, BODY, dot, mul, sub, unit, v } from "./rig.js";
import type { StudyPose, Vec3 } from "./rig.js";
import { body, cycle, SIDES, stages, study, Y, Z } from "./expansion-common.js";
import { grip, rod, roller, toe } from "./machine-common.js";
import { attachRope, cableStation, idleArm } from "./cable-common.js";

/** The attachment wraps the distal shin; the cable meets its outer eyelet. */
function ankleCuff(pose: StudyPose, anchor: Vec3, distance = .045, width = .07, radius = .044): void {
  const j = pose.joints, axis = unit(sub(j.rightKnee, j.rightAnkle)), center = add(j.rightAnkle, mul(axis, distance));
  const toward = sub(anchor, center), outward = unit(sub(toward, mul(axis, dot(toward, axis)))), eyelet = add(center, mul(outward, radius));
  pose.apparatus = { ...pose.apparatus, rollers: [...pose.apparatus?.rollers ?? [], roller("ankle-cuff", center, width, radius, axis)], cables: [...pose.apparatus?.cables ?? [], { id: "ankle-cable", a: anchor, b: eyelet }] };
}

export const cablePullThroughStudy = study("cable-pull-through", "Cable Pull-through", "绳索胯下拉", "背向低滑轮，绳把从双腿之间通过；髋向后折叠再伸直，双臂保持近直", phase => {
  const a = cycle(phase), angle = .15 + .95 * a, hips = v(0, .915 - .21 * a, -.30 * a), up = v(0, Math.cos(angle), Math.sin(angle));
  const pose: StudyPose = { joints: body(hips, up, [v(-.22, .07, 0), v(.22, .07, 0)]), feet: "air", shorts: { hipFlexion: true }, apparatus: {}, camera: { yaw: 112, pitch: 12, viewBox: "-40 5 435 350" } };
  for (const [side, sign] of SIDES) {
    const shoulder = pose.joints[`${side}Shoulder`], palm = v(sign * .07, shoulder.y - .605, shoulder.z + .15);
    grip(pose, side, palm, Y, v(sign * .5, -1, 0));
  }
  const anchor = v(0, .14, -1.0); cableStation(pose, "low", anchor, 1.70); attachRope(pose, anchor, .34); return routeStation(pose);
}, stages("站直握绳", "髋向后折叠", "保持背部平稳"), 4000);

export const cableGluteKickbackStudy = study("cable-glute-kickback", "Cable Glute Kickback", "绳索后踢腿", "双手扶架、左脚站稳，右侧踝带连接低位绳索；膝角保持微屈，由髋带动整条腿后伸", phase => {
  const a = cycle(phase), angle = .24 + .66 * a, hips = v(0, .930, 0), up = unit(v(0, 1, .30));
  const knee = add(add(hips, v(.1, 0, 0)), mul(v(0, -Math.cos(angle), -Math.sin(angle)), BODY.thigh)), ankle = add(knee, mul(v(0, -Math.cos(angle + .15), -Math.sin(angle + .15)), BODY.shin));
  const footAngle = angle + .15 - .24, forward = v(0, -Math.sin(footAngle), Math.cos(footAngle)), normal = v(0, Math.cos(footAngle), Math.sin(footAngle));
  const joints = body(hips, up, [v(-.17, .07, 0), ankle]), pose: StudyPose = { joints, feet: "air", footFrames: { right: { forward, normal } }, apparatus: {}, camera: { yaw: 112, pitch: 11, viewBox: "-40 10 435 345" } }; joints.rightKnee = knee;
  joints.rightToe = toe(ankle, forward, normal); pose.surfaceFeet = true;
  const anchor = v(.17, .13, .78); cableStation(pose, "low", anchor, 1.70); ankleCuff(pose, anchor);
  const rods = [...pose.apparatus!.rods!, rod("handle-bridge", v(.17, 1.17, .78), v(0, 1.17, .54)), rod("handle-crossbar", v(-.32, 1.17, .54), v(.32, 1.17, .54))];
  for (const [side, sign] of SIDES) {
    const handle = v(sign * .27, 1.17, .54); grip(pose, side, handle, Y, v(sign, -.5, 0));
    rods.push(rod(`${side}-support-handle`, add(handle, v(0, -.08, 0)), add(handle, v(0, .08, 0))));
  }
  pose.apparatus = { ...pose.apparatus, rods }; return routeStation(pose);
}, stages("踝带固定、扶架", "从髋部向后伸腿", "膝角保持不变"), 3800);

export const cableHipAbductionStudy = study("standing-cable-hip-abduction", "Standing Cable Hip Abduction", "站姿绳索髋外展", "左侧扶架、左脚站稳，远侧右腿向外打开；骨盆保持水平，绳索从支撑腿前通过", phase => {
  const a = cycle(phase), angle = .18 + .48 * a, hips = v(0, .935, 0), leg = v(Math.sin(angle), -Math.cos(angle), 0);
  const knee = add(add(hips, v(.1, 0, 0)), mul(leg, BODY.thigh)), ankle = add(knee, mul(leg, BODY.shin)), joints = body(hips, Y, [v(-.17, .07, 0), ankle]); joints.rightKnee = knee;
  const pose: StudyPose = { joints, feet: "air", apparatus: {}, camera: { yaw: 28, pitch: 10, viewBox: "-45 10 435 345" } }; idleArm(pose, "right");
  const anchor = v(-.65, .13, .60); cableStation(pose, "low", anchor, 1.73); ankleCuff(pose, anchor, .11, .045, .058);
  const handle = v(-.55, 1.25, .35); grip(pose, "left", handle, Y, v(-1, -.3, 0));
  pose.apparatus = { ...pose.apparatus, rods: [...pose.apparatus!.rods!, rod("support-handle", add(handle, v(0, -.10, 0)), add(handle, v(0, .10, 0))), rod("handle-brace", v(-.65, 1.25, .60), handle)] };
  const normal = mul(leg, -1);
  joints.rightToe = toe(ankle, Z, normal); pose.footFrames = { right: { forward: Z, normal } }; pose.localOcclusion = { hips: true }; return routeStation(pose);
}, stages("扶架单腿站稳", "右腿向外打开", "骨盆保持水平"), 3800);

export const lowerCableStudies = [cablePullThroughStudy, cableGluteKickbackStudy, cableHipAbductionStudy] as const;
