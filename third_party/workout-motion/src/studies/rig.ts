export interface Vec3 { x: number; y: number; z: number }
export const v = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
export const add = (a: Vec3, b: Vec3): Vec3 => v(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub = (a: Vec3, b: Vec3): Vec3 => v(a.x - b.x, a.y - b.y, a.z - b.z);
export const mul = (a: Vec3, scale: number): Vec3 => v(a.x * scale, a.y * scale, a.z * scale);
export const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const length = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
export const unit = (a: Vec3): Vec3 => mul(a, 1 / (length(a) || 1));
export const cross = (a: Vec3, b: Vec3): Vec3 => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const blend = (a: Vec3, b: Vec3, amount: number): Vec3 => add(a, mul(sub(b, a), amount));
export const rep = (phase: number): number => (1 - Math.cos(phase * Math.PI * 2)) / 2;
export const BODY = Object.freeze({ upperArm: 0.305, forearm: 0.285, thigh: 0.445, shin: 0.425, torso: 0.49, shoulderHalf: 0.20, hipHalf: 0.10 });

/** A fixed-length two-bone chain, bent toward a world-space direction. */
export function bendJoint(start: Vec3, end: Vec3, first: number, second: number, pole: Vec3): Vec3 {
  const delta = sub(end, start);
  const distance = length(delta);
  if (distance > first + second + 1e-6 || distance < Math.abs(first - second) - 1e-6) {
    throw new RangeError(`Unreachable joint target: ${distance.toFixed(4)} for ${first} + ${second}`);
  }
  const direction = unit(delta);
  const along = (first * first - second * second + distance * distance) / (2 * distance);
  const height = Math.sqrt(Math.max(0, first * first - along * along));
  const bend = unit(sub(pole, mul(direction, dot(pole, direction))));
  return add(add(start, mul(direction, along)), mul(bend, height));
}

export type HandWrap = {center:Vec3;axis:Vec3;outward:Vec3;curl:number;lift?:number;floorCenter?:Vec3;handle?:readonly Vec3[];radii?:readonly number[];radius:number};
export type JointName = "head" | "neck" | "leftShoulder" | "rightShoulder" | "leftElbow" | "rightElbow" | "leftWrist" | "rightWrist" | "leftHip" | "rightHip" | "leftKnee" | "rightKnee" | "leftAnkle" | "rightAnkle" | "leftToe" | "rightToe";
export interface StudyPose {
  joints: Record<JointName, Vec3>;
  /** Optional fixed thorax anchor when scapular elevation moves the shoulder joints. */
  torsoShoulders?: Vec3;
  /** Optional constant-arclength spinal bend used only by newly authored core studies. */
  torsoCurve?: { pelvisUp: Vec3; flexion: number; lateral?: number; twist?: number };
  /** New grounded studies keep sampled surface envelopes free of spline overshoot. */
  exactSurfaceContours?: true;
  /** Ground only the selected shoe hulls without changing head, palms or garments. */
  exactFeetContours?: true;
  /** Independent skull side axis for an explicitly authored head turn. */
  headSide?: Vec3;
  /** Shaft contacts; optional palmNormal points out of the palmar surface, not toward the wrist. */
  handholds?: Partial<Record<"left" | "right", { center: Vec3; axis: Vec3; grip?: "pronated" | "neutral"; palmNormal?: Vec3; thumb?: Vec3 }>>;
  /** Continuous hand closure around a finite handle. A supported palm can
   * approach the wrap from a separate planted orientation. */
  wraps?: Partial<Record<"left"|"right",HandWrap>>;
  /** A plate-edge pinch: fingers and thumb oppose across the finite plate. */
  pinches?: Partial<Record<"left" | "right", { edge: Vec3; normal: Vec3; down: Vec3; halfThickness: number }>>;
  /** Palm volume center; forward points toward fingertips, normal away from support. */
  handContacts?: Partial<Record<"left" | "right", { center: Vec3; forward: Vec3; normal: Vec3 }>>;
  /** Opt-in readable surface detail for foreshortened arm poses. */
  anatomy?: { surfaceArms?: boolean };
  /** Refine local body/equipment overlap without changing other illustrations. */
  occlusion?: "surface";
  /** Resolve local head/pad and supported foot/box overlaps. */
  supportOcclusion?: boolean;
  /** Opt-in contact repairs for overlaps, without changing other art. */
  localOcclusion?: { handheld?: boolean; elbows?: boolean; shoulders?: boolean; shoulderInk?: boolean; chestBar?: boolean; hips?: boolean; rollers?: boolean };
  /** Surface-attached detail for revised shoes, with true local depth. */
  surfaceFeet?: true;
  /** Dashed annotations show the travel of a moving load, separate from apparatus. */
  motionGuides?: readonly { id: string; from: Vec3; to: Vec3 }[];
  dumbbells?: readonly { id: string; center: Vec3; axis: Vec3; halfLength: number; plateRadius: number }[];
  /** Spherical exercise equipment with material seam rotation. */
  balls?: readonly { id: string; center: Vec3; radius: number; rotation?: number }[];
  /** Rigid spherical bell and open handle; up points from the ball to its grip. */
  kettlebells?: readonly { id: string; center: Vec3; axis: Vec3; up: Vec3; radius: number; handleHalfWidth: number; handleRise: number; handleRadius: number; legDepth?: true; splitHandle?: true }[];
  /** Sparse apparatus geometry; rods/cables split in depth by the renderer. */
  apparatus?: {
    rods?: readonly { id: string; a: Vec3; b: Vec3; radius?: number; palmOcclusion?:true }[];
    cables?: readonly { id: string; a: Vec3; b: Vec3 }[];
    /** Center is the top-surface center. Axis runs along the pad; width is world X. */
    pads?: readonly { id: string; center: Vec3; axis: Vec3; across?: Vec3; normal?: Vec3; length: number; width: number; thickness: number; headSupport?: boolean; armSupport?: boolean; handSupport?: boolean; backdrop?: boolean }[];
    /** Cylindrical machine pads and pivots; center lies on the cylinder axis. */
    rollers?: readonly { id: string; center: Vec3; axis: Vec3; length: number; radius: number }[];
  };
  bar?: { center: Vec3; halfLength: number; plateRadius: number; support: "hands" | "upper-back"; kind?: "barbell" | "pull-up-bar"; grip?: "pronated" | "supinated"; frontRack?: number; depthPolicy?: "physical" };
  landmine?: { pivot: Vec3; tip: Vec3; plateRadius: number; hand: "left" | "right"; orthogonalFrame?: true };
  /** Fixed apparatus, with center at the middle of its bottom face. */
  boxes?: readonly { id: string; center: Vec3; width: number; depth: number; height: number }[];
  /** Optional bar contact separate from the wrist joint, e.g. a front-rack hand. */
  grips?: Partial<Record<"left" | "right", Vec3>>;
  /** Airborne shoes retain their ankle-relative height instead of reaching ground. */
  feet?: "flat" | "air";
  /** Optional ankle-relative shoe rotation in radians; positive lifts the toes. */
  footPitch?: Partial<Record<"left" | "right", number>>;
  /** Explicit shoe frame for inclined machine footplates, without Euler-angle ambiguity. */
  footFrames?: Partial<Record<"left" | "right", { forward: Vec3; normal: Vec3 }>>;
  /** Opt-in pelvis-to-thigh fabric transition for deeply flexed hip poses. */
  shorts?: { hipFlexion?: boolean; anchoredWaist?: boolean; continuousYoke?: boolean };
  /** Optional local floor marks beside separated support points, in world space. */
  groundContacts?: readonly Vec3[];
  camera?: { yaw: number; pitch?: number; viewBox?: string };
  /** A bench along world Z, top surface at height. */
  bench?: { height: number; start: number; end: number; halfWidth: number };
}
export interface MotionStudy {
  id: string;
  label: string;
  chinese: string;
  subtitle: string;
  durationMs: number;
  /** An authored static support exercise; it must not acquire an artificial repetition. */
  isometric?: true;
  /** Named points for inspecting a multi-stage action without assuming .5 is its end. */
  keyframes?: readonly { phase: number; label: string }[];
  pose: (phase: number) => StudyPose;
}
