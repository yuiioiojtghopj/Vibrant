import { hipDrive, leverDrive } from "./machine-drive.js";
import { add, bendJoint, BODY, mul, unit, v } from "./rig.js";
import type { StudyPose } from "./rig.js";
import { body, cycle, SIDES, stages, study, X, Y, Z } from "./expansion-common.js";
import { grip, handlesAtSides, middle, pad, positionSeat, rod, roller, seated, toe, tower } from "./machine-common.js";

export function legPressPose(phase: number, mounted: boolean) {
  const a = cycle(phase), travel = .23 * a, up = unit(v(0, .76, -.65)), front = v(0, -up.z, up.y);
  const hips = v(0, .38, -.15), ankles = [v(-.20, .68 + travel, .28 + travel), v(.20, .68 + travel, .28 + travel)] as const;
  const joints = body(hips, up, ankles, v(0, 1, -.3)), forward = unit(v(0, 1, -1)), normal = unit(v(0, -1, -1));
  const plate = add(add(middle(...ankles), mul(forward, .06)), mul(normal, -.07));
  const axle = add(add(plate, mul(normal, -.22)), mul(forward, .12)), railOffset = axle.y - axle.z;
  const seatAxis = v(0, -Math.sin(Math.PI / 12), Math.cos(Math.PI / 12)), seatNormal = v(0, Math.cos(Math.PI / 12), Math.sin(Math.PI / 12));
  const seatCenter = add(add(hips, mul(seatAxis, .10)), mul(seatNormal, -.09565));
  const pose: StudyPose = { joints, feet: "air", footFrames: { left: { forward, normal }, right: { forward, normal } }, shorts: { hipFlexion: true },
    apparatus: { pads: [pad("seat", seatCenter, seatAxis, .40, .42, seatNormal), pad("back", add(add(hips, mul(up, .32)), mul(front, -.125)), up, .84, .34, front), pad("footplate", plate, forward, .48, .72, normal, X, .045)], rods: [
      rod("base", v(0, .025, -.78), v(0, .025, 1.10)), rod("seat-support", v(0, .03, -.28), add(seatCenter, mul(seatNormal, -.065))),
      ...SIDES.flatMap(([side, sign]) => [rod(`${side}-rail`, v(sign * .46, .05 + railOffset, .05), v(sign * .46, .99 + railOffset, .99)), rod(`${side}-rail-post`, v(sign * .46, .03, .99), v(sign * .46, .99 + railOffset, .99)), rod(`${side}-sled-brace`, add(plate, v(sign * .29, 0, 0)), add(axle, v(sign * .29, 0, 0))), rod(`${side}-sled-axle`, add(axle, v(sign * .29, 0, 0)), add(axle, v(sign * .62, 0, 0)))]),
    ], rollers: SIDES.map(([side, sign]) => roller(`${side}-load`, add(axle, v(sign * .52, 0, 0)), .07, .15)) }, camera: { yaw: 102, pitch: 5, viewBox: "-30 105 395 250" } };
  for (const [side] of SIDES) {
    const hip = joints[`${side}Hip`], ankle = joints[`${side}Ankle`];
    joints[`${side}Knee`] = bendJoint(v(ankle.x, hip.y, hip.z), ankle, Math.sqrt(BODY.thigh ** 2 - (ankle.x - hip.x) ** 2), BODY.shin, v(0, 1, -.3));
    joints[`${side}Toe`] = toe(ankle, forward, normal);
  }
  handlesAtSides(pose);
  if (!mounted) return pose;
  const handleAxis = v(0, Math.sin(.40), Math.cos(.40));
  for (const [side] of SIDES) {
    const h = pose.handholds![side]!;
    h.axis = handleAxis;
    const end = add(h.center, mul(handleAxis, -.10));
    pose.apparatus!.rods = pose.apparatus!.rods!.map(r => {
      if (r.id === side + "-handle") return rod(r.id, end, add(h.center, mul(handleAxis, .10)), .013);
      if (r.id === side + "-handle-post") return rod(r.id, add(end, mul(Y, -.20)), end);
      return r;
    });
  }
  pose.apparatus!.rods=[...pose.apparatus!.rods!, rod('rail-base', v(-.46,.025,.99),v(.46,.025,.99),.025)];
  supportHandles(pose);
  return pose;
}
export const legPressStudy = study("leg-press", "45° Leg Press", "45°腿举", "背臀固定在座垫，双脚贴住踏板，伸腿推动滑车沿45°导轨往返", phase => legPressPose(phase, true), stages("屈膝贴板", "伸腿推车", "腿部近伸直"), 4300);

export const hackSquatStudy = study("hack-squat", "Hack Squat", "哈克深蹲", "双脚固定踏板，肩背贴垫，身体与滑车沿45°导轨一起下沉并站起", phase => {
  const a = cycle(phase), up = unit(v(0, 1, -1)), front = unit(v(0, 1, 1));
  const hips = v(0, .70 - .35 * a, -.08 + .35 * a), forward = v(0, Math.sin(.15), Math.cos(.15)), normal = v(0, Math.cos(.15), -Math.sin(.15));
  const ankles = [v(-.19, .20, .62), v(.19, .20, .62)] as const, joints = body(hips, up, ankles, Z);
  const back = add(add(hips, mul(up, .29)), mul(front, -.125));
  const pose: StudyPose = { joints, feet: "air", footFrames: { left: { forward, normal }, right: { forward, normal } }, shorts: { hipFlexion: true },
    apparatus: { pads: [pad("footplate", add(add(middle(...ankles), mul(forward, .06)), mul(normal, -.07)), forward, .59, .79, normal, X, .045), pad("back", back, up, .77, .34, front),
      ...SIDES.map(([side]) => pad(`${side}-shoulder`, add(joints[`${side}Shoulder`], mul(up, .0731)), front, .28, .16, mul(up, -1)))],
      rods: [rod("base", v(0, .035, -1.03), v(0, .035, 1.06)), rod('rail-base',v(-.53,.025,-1.0067767),v(.53,.025,-1.0067767),.025), rod('plate-support',v(0,.035,.69),v(0,.09,.69)), ...SIDES.flatMap(([side, sign]) => [rod(`${side}-rail`, v(sign * .53, .12, .3232233), v(sign * .53, 1.45, -1.0067767)), rod(`${side}-rear-post`, v(sign * .53, .03, -1.0067767), v(sign * .53, 1.45, -1.0067767)), rod(`${side}-sled-axle`, add(back, v(sign * .17, 0, 0)), add(back, v(sign * .65, 0, 0)))])],
      rollers: SIDES.map(([side, sign]) => roller(`${side}-load`, add(back, v(sign * .61, 0, 0)), .07, .15)) }, camera: { yaw: 59, pitch: 12, viewBox: "-15 45 380 310" } };
  const rods = [...pose.apparatus!.rods!];
  for (const [side, sign] of SIDES) {
    const hip = joints[`${side}Hip`], ankle = joints[`${side}Ankle`];
    joints[`${side}Knee`] = bendJoint(v(ankle.x, hip.y, hip.z), ankle, Math.sqrt(BODY.thigh ** 2 - (ankle.x - hip.x) ** 2), BODY.shin, Z);
    joints[`${side}Toe`] = toe(joints[`${side}Ankle`], forward, normal);
    const center = add(joints[`${side}Shoulder`], v(sign * .13, -.08, .17));
    grip(pose, side, center, X, v(sign, -.8, .1));
    const cushion = pose.apparatus!.pads!.find(p => p.id === side + "-shoulder")!;
    const spine = add(back, mul(X, sign * .14));
    rods.push(rod(side + "-pad-upright", spine, add(spine, mul(up, .41)), .016),
      rod(side + "-pad-bracket", add(spine, mul(up, .41)), add(cushion.center, mul(up, .065)), .016));
    rods.push(rod(`${side}-handle`, add(center, v(-.07, 0, 0)), add(center, v(.07, 0, 0))));
    rods.push(rod(`${side}-handle-brace`, add(back, v(sign * .35, 0, 0)), add(center, v(sign * .07, 0, 0))));
  }
  pose.apparatus = { ...pose.apparatus, rods }; return pose;
}, stages("肩背贴垫", "滑车下沉", "屈膝蹲底"), 4300);

function supportHandles(pose: StudyPose) {
  const apparatus = pose.apparatus!;
  const mounts = apparatus.rods!.filter(r => r.id.endsWith("-handle-post")).map(post =>
    rod(post.id + "-brace", post.a, v(0, .035, post.a.z)));
  apparatus.rods = [...apparatus.rods!, ...mounts];
}

function kneeMachine(phase: number, curl: boolean): StudyPose {
  const a = cycle(phase), angle = curl ? -.12 - 1.73 * a : -1.48 + 1.36 * a, pose = seated(.68), j = pose.joints;
  const direction = v(0, Math.sin(angle), Math.cos(angle)), normal = v(0, Math.cos(angle), -Math.sin(angle));
  for (const [side, sign] of SIDES) {
    const knee = add(j[`${side}Hip`], v(sign * .05, -.015, Math.sqrt(BODY.thigh ** 2 - .05 ** 2 - .015 ** 2)));
    j[`${side}Knee`] = knee; j[`${side}Ankle`] = add(knee, mul(direction, BODY.shin));
    const ankleAngle = angle - (curl ? .45 : 0);
    const forward = v(0, Math.cos(ankleAngle), -Math.sin(ankleAngle)), soleNormal = v(0, -Math.sin(ankleAngle), -Math.cos(ankleAngle));
    (pose.footFrames ??= {})[side] = { forward, normal: soleNormal };
    j[`${side}Toe`] = toe(j[`${side}Ankle`], forward, soleNormal);
  }
  handlesAtSides(pose);
  const knee = middle(j.leftKnee, j.rightKnee), ankle = middle(j.leftAnkle, j.rightAnkle);
  const roll = add(add(ankle, mul(direction, -.07)), mul(normal, curl ? -.1105 : .108));
  pose.apparatus = { ...pose.apparatus, rods: [...pose.apparatus!.rods!, ...(curl ? [] : tower(-.60, -.28, 1.42, .13 * a)),
    rod("roller-axle", add(roll, v(-.38, 0, 0)), add(roll, v(.38, 0, 0))),
    ...SIDES.flatMap(([side, sign]) => [rod(`${side}-pivot-support`, v(sign * .38, .04, knee.z), v(sign * .38, knee.y, knee.z)), rod(`${side}-lever`, v(sign * .38, knee.y, knee.z), v(sign * .38, roll.y, roll.z))])],
    rollers: [roller("ankle-pad", roll, .68, .065), ...SIDES.map(([side, sign]) => roller(`${side}-pivot`, v(sign * .38, knee.y, knee.z), .04, .05)), ...(curl ? [roller("thigh-restraint", add(knee, v(0, .145, -.15)), .65, .055)] : [])] };
  if (curl) pose.apparatus.rods = [...pose.apparatus.rods!, ...SIDES.map(([side, sign]) => rod(`${side}-restraint-brace`, v(sign * .38, knee.y, knee.z), v(sign * .325, knee.y + .145, knee.z - .15)))];
  if (curl) pose.localOcclusion = { rollers: true };
  positionSeat(pose);
  if (curl) {
    const apparatus = pose.apparatus!;
    apparatus.pads = apparatus.pads!.map(p => p.id === "seat" ? { ...p, length: .42 } : p);
    // Bearings sit outside the swept plane of each lever.
    apparatus.rods = apparatus.rods!.flatMap(r => {
      if (!r.id.endsWith("-pivot-support")) return [r];
      const x = Math.sign(r.a.x) * .45;
      return [rod(r.id, v(x, .03, knee.z), v(x, knee.y, knee.z)),
        rod(r.id + "-shaft", r.b, v(x, knee.y, knee.z)),
        rod(r.id + "-foot", v(x, .03, knee.z), v(x, .03, .56))];
    });
    supportHandles(pose);
    leverDrive(pose, v(-.38, knee.y, knee.z), .13 / 1.73, 1.73 * a, 1);
  }
  pose.camera = { yaw: curl ? 110 : 64, pitch: 12, viewBox: "-30 95 400 265" }; return pose;
}
export const legExtensionStudy = study("seated-leg-extension", "Seated Leg Extension", "坐姿腿屈伸", "膝对齐器械转轴，滚垫贴小腿前侧，保持大腿固定并伸直小腿", p => kneeMachine(p, false), stages("屈膝就位", "伸膝抬垫", "小腿近水平"));
export const legCurlStudy = study("seated-leg-curl", "Seated Leg Curl", "坐姿腿弯举", "大腿由上方压垫固定，后侧滚垫随小腿向下向后卷入座椅下方", p => kneeMachine(p, true), stages("直腿托垫", "屈膝下卷", "小腿向后"));

function hipMachine(phase: number, adduction: boolean): StudyPose {
  const a = cycle(phase), spread = .12 + .57 * (adduction ? 1 - a : a), pose = seated(.65), j = pose.joints;
  const pads = [...pose.apparatus!.pads!], rods = [...pose.apparatus!.rods!];
  for (const [side, sign] of SIDES) {
    const forward = v(sign * Math.sin(spread), 0, Math.cos(spread)), outward = v(sign * Math.cos(spread), 0, -Math.sin(spread));
    const thigh = add(mul(forward, Math.sqrt(1 - .08 ** 2)), v(0, -.08, 0));
    const knee = add(j[`${side}Hip`], mul(thigh, BODY.thigh)), ankle = add(knee, add(mul(forward, .11 * BODY.shin), v(0, -Math.sqrt(1 - .11 ** 2) * BODY.shin, 0)));
    j[`${side}Knee`] = knee; j[`${side}Ankle`] = ankle; j[`${side}Toe`] = toe(ankle, forward, Y);
    (pose.footFrames ??= {})[side] = { forward, normal: Y };
    const contact = add(add(knee, mul(forward, -.075)), mul(outward, adduction ? -.080 : .080));
    pads.push(pad(`${side}-knee-pad`, contact, Y, .20, .18, mul(outward, adduction ? 1 : -1), forward, .045));
    const foot = add(add(ankle, mul(forward, .06)), v(0, -.07, 0));
    pads.push(pad(`${side}-footrest`, foot, forward, .31, .16, Y, mul(outward, sign), .035));
    const pivot = v(sign * .10, .13, 0), end = v(knee.x, .13, knee.z);
    rods.push(rod(`${side}-swing-arm`, pivot, end), rod(`${side}-pad-post`, end, add(contact, mul(outward, adduction ? -.045 : .045))), rod(`${side}-foot-support`, end, add(foot, v(0, -.035, 0))));
  }
  for (const [side, sign] of SIDES) {
    const center = add(j[`${side}Hip`], v(sign * .19, -.12, -.045));
    grip(pose, side, center, Z, v(sign, -.5, -.4));
    rods.push(rod(`${side}-handle`, add(center, v(0, 0, -.10)), add(center, v(0, 0, .10)), .013),
      rod(`${side}-handle-post`, v(center.x, .03, center.z - .10), add(center, v(0, 0, -.10))));
  }
  pose.apparatus = { ...pose.apparatus, pads, rods };
  positionSeat(pose, v(0, -.09, Math.sqrt(1 - .09 ** 2))); const apparatus = pose.apparatus!;
  apparatus.rods = apparatus.rods!.map(r => r.id === "seat-post"
    ? rod(r.id, v(0, .035, .16), add(r.b, v(0, -.012, .12))) : r);
  hipDrive(pose, .57 * a, adduction);
  pose.camera = { yaw: 28, pitch: 20, viewBox: "10 90 345 270" }; return pose;
}
export const hipAbductionStudy = study("hip-abduction-machine", "Machine Hip Abduction", "器械髋外展", "背臀留在座垫，膝外侧推开活动垫，双脚随各自脚踏向外移动", p => hipMachine(p, false), stages("双腿靠拢", "向外推垫", "双腿打开"));
export const hipAdductionStudy = study("hip-adduction-machine", "Machine Hip Adduction", "器械髋内收", "从宽站距坐姿开始，膝内侧夹住活动垫，双腿向中间合拢", p => hipMachine(p, true), stages("双腿打开", "向内夹垫", "双腿合拢"));

export const lowerMachineStudies = [legPressStudy, hackSquatStudy, legExtensionStudy, legCurlStudy, hipAbductionStudy, hipAdductionStudy] as const;
