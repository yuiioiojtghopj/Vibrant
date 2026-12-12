import { add, bendJoint, BODY, dot, mul, sub, v } from "./rig.js";
import { arm, body, cycle, SIDES, stages, study, X, Y, Z } from "./expansion-common.js";
import { cleanChannel } from "./clean.js";
import { pad } from "./machine-common.js";
import { floorBody, foot, legTo, supportHand } from "./bodyweight-common.js";

export const bodyweightSquatStudy = study("bodyweight-squat", "Bodyweight Squat", "徒手深蹲", "双脚固定、膝盖跟随脚尖，双臂前伸平衡，屈髋屈膝后站起", phase => {
  const a = cycle(phase), lean = .08 + .35 * a, pose = floorBody(v(0, .915 - .45 * a, -.18 * a), v(0, Math.cos(lean), Math.sin(lean))), j = pose.joints;
  for (const [side, sign] of SIDES) {
    const ankle = v(sign * .22, .07, 0), forward = v(sign * Math.sin(.22), 0, Math.cos(.22)), normal = v(forward.z, 0, -forward.x), hip = j[`${side}Hip`], offset = dot(sub(hip, ankle), normal);
    foot(pose, side, ankle, forward);
    j[`${side}Knee`] = bendJoint(sub(hip, mul(normal, offset)), ankle, Math.sqrt(BODY.thigh ** 2 - offset ** 2), BODY.shin, forward);
    arm(j, side, add(j[`${side}Shoulder`], v(sign * .01, -.14, .56)), v(sign * .2, -.5, .2));
  }
  pose.camera = { yaw: 49, pitch: 10, viewBox: "0 15 360 340" }; return pose;
}, stages("站立前伸双臂", "屈髋下蹲", "膝盖跟随脚尖"), 3800);

const stride = cleanChannel([[0, 0], [.067, 0], [.22, 1], [.73, 1], [.94, 0], [1, 0]]);
const sink = cleanChannel([[0, 0], [.22, 0], [.47, 1], [.73, 0], [1, 0]]);
const lift = cleanChannel([[0, 0], [.067, 0], [.10, .08], [.22, 0], [.73, 0], [.87, .08], [.94, 0], [1, 0]]);
const lateralWeight = cleanChannel([[0, 0], [.065, -.165], [.099, -.165], [.22, .19], [.47, .536], [.73, .19], [.858, -.165], [.94, -.165], [1, 0]]);
export const lateralLungeStudy = study("lateral-lunge", "Lateral Lunge", "侧弓步蹲", "右脚向侧方跨稳后屈髋下沉，左腿接近伸直，右脚蹬地返回站位", phase => {
  const t = ((phase % 1) + 1) % 1, s = stride(t), d = sink(t), lean = .08 + .14 * s + .23 * d;
  const hips = v(lateralWeight(t), .897 - .182 * s - .152 * d, -.07 * s - .08 * d);
  const pose = { joints: body(hips, v(0, Math.cos(lean), Math.sin(lean)), [v(-.16, .07, 0), v(.16 + .425 * s, .07 + lift(t), 0)]), feet: "air" as const, shorts: { hipFlexion: true } };
  for (const [side, sign] of SIDES) {
    const j = pose.joints; j[`${side}Knee`] = bendJoint(j[`${side}Hip`], j[`${side}Ankle`], BODY.thigh, BODY.shin, v(sign * .10, 0, 1));
    if (side === "right") {
      const hip = j.rightHip, ankle = j.rightAnkle, offset = hip.x - ankle.x;
      const tracking = Math.max(0, Math.min(1, (.57 - Math.abs(offset)) / .274 * s));
      const lateral = offset * (1 - tracking * tracking * (3 - 2 * tracking)) * .5;
      j.rightKnee = bendJoint(v(ankle.x + lateral, hip.y, hip.z), v(ankle.x + lateral, ankle.y, ankle.z),
        Math.sqrt(BODY.thigh ** 2 - (offset - lateral) ** 2), Math.sqrt(BODY.shin ** 2 - lateral ** 2), Z);
    }
    arm(j, side, add(j[`${side}Shoulder`], v(sign * (.06 - .15 * s), -.54 + .34 * s + .08 * d, .08 + .24 * s + .05 * d)), v(sign * .8, -.5, 0));
  }
  return { ...pose, groundContacts: [v(-.16, 0, 0), v(.16+.425*s, 0, 0)], camera: { yaw: 29, pitch: 10, viewBox: "-5 15 440 340" } };
}, [{ phase: 0, label: "站立准备" }, { phase: .22, label: "侧跨落稳" }, { phase: .47, label: "侧腿承重下沉" }, { phase: .73, label: "右脚蹬地" }, { phase: .90, label: "收腿回位" }], 4500);

export const wallSitStudy = study("wall-sit", "Wall Sit", "靠墙静蹲", "背部靠固定墙面，双脚全掌着地，屈膝保持静态支撑", () => {
  const pose = floorBody(v(0, .53, 0), Y);
  for (const [side, sign] of SIDES) {
    legTo(pose, side, v(sign * .17, .07, .45), Z);
    arm(pose.joints, side, add(pose.joints[`${side}Shoulder`], v(sign * .15, -.55, .05)), v(sign, -.2, .2));
  }
  pose.apparatus = { pads: [{ ...pad("wall", v(0, .84, -.125), Y, 1.68, 1.02, Z, X, .025), backdrop: true }] };
  pose.camera = { yaw: 57, pitch: 11, viewBox: "20 55 335 300" }; return pose;
}, [{ phase: 0, label: "靠墙保持" }, { phase: .50, label: "双脚稳定支撑" }], 4200, true);

export const singleLegGluteBridgeStudy = study("single-leg-glute-bridge", "Single-leg Glute Bridge", "单腿臀桥", "左脚和肩背支撑，右腿屈膝抬起，骨盆保持水平并伸髋后回落", phase => {
  const a = cycle(phase), angle = .05 + .43 * a, up = v(0, -Math.sin(angle), -Math.cos(angle));
  const sections = [[.02, .086], [.16, .092], [.34, .096], [.54, .117], [.78, .125], [.96, .100], [1.04, .077]];
  const hipY = Math.max(...sections.map(([t, depth]) => t * BODY.torso * Math.sin(angle) + depth * Math.cos(angle)));
  const pose = floorBody(v(0, hipY, -.50 + BODY.torso * Math.cos(angle)), up), j = pose.joints;
  legTo(pose, "left", v(-.14, .07, .49), Y);
  j.rightKnee = add(j.rightHip, v(0, BODY.thigh, 0)); foot(pose, "right", add(j.rightKnee, v(0, 0, BODY.shin)), Y, v(0, 0, -1));
  const shoulders = mul(add(j.leftShoulder, j.rightShoulder), .5), rise = .1151 - shoulders.y;
  j.neck = add(shoulders, v(0, rise, -Math.sqrt(.115 ** 2 - rise ** 2)));
  j.head = add(j.neck, v(0, -.017, -Math.sqrt(.120 ** 2 - .017 ** 2)));
  for (const [side, sign] of SIDES) supportHand(pose, side, v(sign * .29, 0, .03), v(sign, .2, .2));
  pose.groundContacts = [v(-.14, 0, .49), v(-.24, 0, -.50), v(.24, 0, -.50)];
  pose.camera = { yaw: 112, pitch: 20, viewBox: "-10 150 365 205" }; return pose;
}, stages("单脚屈膝支撑", "骨盆整体抬高", "单腿伸髋顶点"), 3700);

export const lowerBodyweightStudies = [bodyweightSquatStudy, lateralLungeStudy, wallSitStudy, singleLegGluteBridgeStudy] as const;
