import { add, v } from "./rig.js";
import type { StudyPose, Vec3 } from "./rig.js";
import { X, Y, Z, SIDES } from "./expansion-common.js";
import { pad, rod, roller } from "./machine-common.js";

type Cable = { id: string; a: Vec3; b: Vec3 };

// Thread the free end from the top of the load to the drum. The initial
// wrap keeps the anchorage on the drum even when the stack is at rest.
export function wind(cables: Cable[], id: string, at: (angle: number) => Vec3, angle: number, count: number) {
  let a = at(0);
  for (let i = 1; i <= count; i++) {
    const b = at(angle * i / count);
    cables.push({ id: id + "-" + i, a, b });
    a = b;
  }
  return a;
}

// Each top coordinate describes the upper face of a solid plate. The tray
// rests on the foot of the guide frame and the two straps lift it from below.
export function suspendedStack(x: number, z: number, lift: number, height: number, clearance = 0) {
  const tray = .068 + clearance + lift, top = tray + 6 * .024, eye = v(x, top + .018, z);
  const pads = [pad("stack-tray", v(x, tray, z), Z, .14, .228, Y, X, .018)];
  for (let i = 0; i < 6; i++) {
    pads.push(pad("weight-stack-" + i, v(x, tray + (i + 1) * .024, z), Z, .13, .198, Y, X, .024));
  }
  const rods = [
    rod("tower-base", v(x - .15, .025, z), v(x + .15, .025, z), .025),
    rod("tower-link", v(x, .025, z), v(0, .025, z > .30 ? .15 : z), .018),
    rod("lift-bridge", v(x - .106, eye.y, z), v(x + .106, eye.y, z), .009),
  ];
  for (const [side, sign] of SIDES) {
    const guide = x + sign * .13, strap = x + sign * .106;
    rods.push(rod("tower-" + side, v(guide, .025 + clearance, z), v(guide, height, z), .016),
      rod("tray-" + side, v(strap, tray, z), v(strap, eye.y, z), .007));
  }
  if (clearance) {
    rods.push(rod("tower-sill", v(x - .13, .034 + clearance, z), v(x + .13, .034 + clearance, z), .016));
    for (const [side, sign] of SIDES) {
      const foot = v(x + sign * .13, .025, z);
      rods.push(rod(side + "-riser", foot, add(foot, v(0, clearance, -.07)), .012),
        rod(side + "-sill-bracket", add(foot, v(0, clearance, -.07)), add(foot, v(0, clearance, 0)), .012));
    }
  }
  return { pads, rods, eye };
}

// Positive rotation about X raises the cable on the negative-Z side.
export function leverDrive(pose: StudyPose, pivot: Vec3, radius: number, angle: number, direction: number) {
  const apparatus = pose.apparatus!, sign = Math.sign(pivot.x);
  const drum = v(sign * .66, pivot.y, pivot.z);
  const stack = suspendedStack(drum.x, drum.z - direction * radius, radius * angle, pivot.y - radius - .025);
  const rim = (q: number) => add(drum, v(0, radius * Math.sin(q), -direction * radius * Math.cos(q)));
  const cables = [{ id: "stack-lift", a: stack.eye, b: rim(0) }];
  const anchor = wind(cables, "drum-wrap", rim, .32 + angle, 32);
  pose.apparatus = { ...apparatus, cables,
    pads: [...apparatus.pads!, ...stack.pads],
    rods: [...apparatus.rods!, ...stack.rods, rod("drive-axle", pivot, drum),
      rod("drum-anchor", drum, anchor, .006)],
    rollers: [...apparatus.rollers!, roller("winding-drum", drum, .044, radius, X)] };
}

// Opposed rollers on the vertical swing shafts transfer both legs' motion
// to the left winding drum. The return sheave redirects the line vertically.
export function hipDrive(pose: StudyPose, angle: number, adduction: boolean) {
  const apparatus = pose.apparatus!, radius = .083, direction = adduction ? 1 : -1;
  const drum = v(-.10, .36, 0), guide = v(-.56, .32, direction * radius);
  const stack = suspendedStack(guide.x - .04, guide.z, radius * angle, .32);
  const guideRim = (q: number) => add(guide, v(-.04 * Math.cos(q), .04 * Math.sin(q), 0));
  const rim = (q: number) => add(drum, v(radius * Math.sin(q), 0, direction * radius * Math.cos(q)));
  const cables = [{ id: "stack-lift", a: stack.eye, b: guideRim(0) }];
  const exit = wind(cables, "guide-wrap", guideRim, Math.PI / 2, 16);
  cables.push({ id: "guide-to-drum", a: exit, b: rim(0) });
  const anchor = wind(cables, "drum-wrap", rim, .32 + angle, 20);
  const rods = [...apparatus.rods!, ...stack.rods, rod("drum-anchor", drum, anchor, .006),
    rod("guide-bearing", v(guide.x, guide.y, guide.z - .06), guide, .012),
    rod("guide-bracket", v(guide.x, guide.y, guide.z - .06), v(guide.x + .09, guide.y, guide.z - .06), .012),
    rod("guide-mount", v(guide.x + .09, guide.y, guide.z - .06), v(guide.x + .09, guide.y, guide.z), .012)];
  const rollers = [roller("winding-drum", drum, .035, radius, Y), roller("stack-guide", guide, .035, .04, Z)];
  for (const [side, sign] of SIDES) {
    const x = sign * .10, center = v(x, .23, 0);
    rods.push(rod(side + "-drive-shaft", v(x, .03, 0), v(x, sign < 0 ? drum.y : center.y, 0), .014));
    rollers.push(roller(side + "-coupling", center, .035, .10, Y));
  }
  rods.push(rod("pivot-crossmember", v(-.10, .03, 0), v(.10, .03, 0)));
  pose.apparatus = { ...apparatus, pads: [...apparatus.pads!, ...stack.pads], rods, rollers, cables };
}
