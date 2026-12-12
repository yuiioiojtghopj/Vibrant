import { add, blend, mul, unit, v } from "./rig.js";
import type { Vec3 } from "./rig.js";
import { frac, smooth } from "./plyometric-common.js";

// Move between the two supported positions while both soles are down.
// The swing starts only after the body has shifted towards the standing leg.
export function supportedStep(start: [Vec3,Vec3], moving: number, target: Vec3, q: number, lift: number, height: number, diagonal=false) {
  const support = start[1-moving], direction = moving === 1 ? -1 : 1;
  const swing = diagonal?frac(q,.35,.65):frac(q,.24,.76), feet: [Vec3,Vec3] = [...start];
  feet[moving] = blend(start[moving],target,smooth(swing));
  feet[moving].y += lift*Math.sin(Math.PI*swing)**2;
  if(diagonal) {
    // Carry the velocity through the middle of double support. The fixed
    // foot remains the pivot while the other advances on the diagonal.
    const other=blend(start[moving],target,smooth(frac(q,.15,.85)));
    const displacement=Math.sin(Math.PI*q);
    const hip=blend(other,support,.5+(.401+.102*(1-displacement**2))*displacement);
    hip.y=height-.014*Math.cos(Math.PI*q)**2;
    hip.z-=.066;
    return {feet,hip,up:unit(v(direction*.185*displacement,1,.23))};
  }
  const weight = smooth(Math.min(q,1-q)/.24);
  const center = mul(add(feet[0],feet[1]),.5);
  const loaded = v(support.x-direction*.022, height, support.z-.066);
  const hip = blend(v(center.x,height-.025,center.z-.066),loaded,weight);
  const up = unit(v(direction*.205*weight,1,.23));
  return { feet, hip, up };
}
