import { add, cross, dot, length, mul, sub, unit, v } from "./rig.js";
import type { StudyPose, Vec3 } from "./rig.js";
import { arm, body, SIDES, X, Y } from "./expansion-common.js";
import { grip, rod, roller } from "./machine-common.js";

export function cableStanding(split = false): StudyPose {
  const up = unit(v(0, 1, split ? .08 : 0));
  const joints = body(v(0, split ? .85 : .925, 0), up, split ? [v(-.18, .07, .25), v(.18, .07, -.25)] : [v(-.17, .07, 0), v(.17, .07, 0)]);
  return { joints, feet: "air", shorts: { hipFlexion: true }, apparatus: { rods: [], cables: [], rollers: [] }, camera: { yaw: 46, pitch: 11, viewBox: "-35 10 425 345" } };
}

export function idleArm(pose: StudyPose, side: "left" | "right"): void {
  const sign = side === "left" ? -1 : 1, hip = pose.joints[`${side}Hip`];
  arm(pose.joints, side, add(hip, v(sign * .21, -.02, .08)), v(sign, -.3, .1));
}

/** A slim cable column; the cable exits at a real pulley rather than a free point. */
export function cableStation(pose: StudyPose, id: string, anchor: Vec3, height = 1.95): void {
  pose.apparatus = { ...pose.apparatus, rods: [...pose.apparatus?.rods ?? [],
    rod(`${id}-column`, v(anchor.x, .025, anchor.z), v(anchor.x, height, anchor.z)),
    rod(`${id}-base-x`, v(anchor.x - .16, .025, anchor.z), v(anchor.x + .16, .025, anchor.z)),
    rod(`${id}-base-z`, v(anchor.x, .025, anchor.z - .22), v(anchor.x, .025, anchor.z + .22)),
  ], rollers: [...pose.apparatus?.rollers ?? [], roller(`${id}-pulley`, anchor, .035, .042, X)] };
}

/** A swivelling D handle keeps its rigid frame ahead of the anatomical wrist. */
export function attachCableHandle(pose: StudyPose, side: "left" | "right", anchor: Vec3, axisHint = Y, halfWidth = .065): void {
  const j = pose.joints, reach = unit(sub(j[`${side}Wrist`], j[`${side}Elbow`])), center = add(j[`${side}Wrist`], mul(reach, .05)), pull = unit(sub(anchor, center));
  let seed = sub(axisHint, mul(pull, dot(axisHint, pull)));
  seed = sub(seed, mul(reach, dot(seed, reach)));
  if (length(seed) < 1e-6) {
    const fallback = Math.abs(reach.x) < .8 ? X : Y;
    seed = sub(fallback, mul(reach, dot(fallback, reach)));
  }
  const shaft = unit(seed), raw = unit(sub(pull, mul(shaft, dot(pull, shaft))));
  const along = Math.max(-1, Math.min(1, dot(raw, reach)));
  let sideward = sub(raw, mul(reach, along));
  if (length(sideward) < 1e-6) sideward = cross(shaft, reach);
  const constrained = Math.max(-.30, along);
  const direction = add(mul(reach, constrained), mul(unit(sideward), Math.sqrt(1 - constrained * constrained)));
  const socket = add(center, mul(direction, .11)), left = add(center, mul(shaft, -halfWidth)), right = add(center, mul(shaft, halfWidth));
  (pose.handholds ??= {})[side] = { center, axis: shaft, grip: Math.abs(dot(axisHint, X)) > .9 ? "pronated" : "neutral" };
  pose.apparatus = { ...pose.apparatus, rods: [...pose.apparatus?.rods ?? [], rod(`${side}-grip`, left, right, .012), rod(`${side}-handle-a`, left, socket, .008), rod(`${side}-handle-b`, right, socket, .008)], cables: [...pose.apparatus?.cables ?? [], { id: `${side}-cable`, a: anchor, b: socket }] };
}

export function pullHandle(pose: StudyPose, side: "left" | "right", center: Vec3, anchor: Vec3, pole: Vec3, axisHint = Y, halfWidth = .065): void {
  grip(pose, side, center, axisHint, pole); attachCableHandle(pose, side, anchor, axisHint, halfWidth);
}

/** Both rope branches have constant length even when their common socket moves. */
export function attachRope(pose: StudyPose, anchor: Vec3, branchLength = .34): void {
  const palms = SIDES.map(([side]) => { const j = pose.joints; return add(j[`${side}Wrist`], mul(unit(sub(j[`${side}Wrist`], j[`${side}Elbow`])), .05)); });
  const middle = mul(add(palms[0], palms[1]), .5), across = unit(sub(palms[1], palms[0])), separation = Math.hypot(...Object.values(sub(palms[1], palms[0]))) / 2;
  const force = unit(sub(sub(anchor, middle), mul(across, dot(sub(anchor, middle), across))));
  const socket = add(middle, mul(force, Math.sqrt(branchLength ** 2 - separation ** 2)));
  pose.apparatus = { ...pose.apparatus, cables: [...pose.apparatus?.cables ?? [], { id: "main-cable", a: anchor, b: socket }, ...SIDES.map(([side], i) => ({ id: `${side}-rope`, a: socket, b: palms[i] }))] };
  for (const [index, [side]] of SIDES.entries()) (pose.handholds ??= {})[side] = { center: palms[index], axis: unit(sub(socket, palms[index])), grip: "neutral" };
}

/** Swivel about a fixed axle centre clear of the upright. The outgoing cable
 * lies in the wheel plane and starts on the tangent facing the attachment. */
export function routeStation(pose: StudyPose): StudyPose {
  const apparatus = pose.apparatus!;
  const rods = [...apparatus.rods!], rollers = [...apparatus.rollers!];
  for (const wheel of apparatus.rollers!) {
    if (!wheel.id.endsWith("-pulley")) continue;
    const column = wheel.center, cable = apparatus.cables!.find(line => line.a === column);
    if (!cable) throw new Error("No load line for " + wheel.id);
    const center = add(column, mul(unit(v(-column.x, 0, -column.z)), .11));
    const offset = sub(cable.b, center), pull = unit(offset), axis = unit(cross(pull, Y));
    const ratio = wheel.radius / length(offset), facing = column.y < 1 ? 1 : -1;
    const normal = add(mul(pull, ratio), mul(unit(cross(axis, pull)), facing * Math.sqrt(1 - ratio ** 2)));
    cable.a = add(center, mul(normal, wheel.radius));
    wheel.center = center;
    wheel.axis = axis;
    const mount = add(center, mul(Y, -.070 * facing));
    rods.push(rod(wheel.id + "-bracket", { ...column, y: mount.y }, mount, .011));
    rollers.push(roller(wheel.id + "-axle", center, .09, .009, axis));
    for (const [side, sign] of SIDES) {
      const across = mul(axis, .039 * sign), corner = add(mount, across);
      rods.push(rod(wheel.id + "-" + side + "-fork", mount, corner, .008),
        rod(wheel.id + "-" + side + "-bearing", corner, add(center, across), .008));
    }
  }
  pose.apparatus = { ...apparatus, rods, rollers };
  return pose;
}
