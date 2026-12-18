/**
 * Animated stick-figure demos. A pose is a set of joint angles; the figure is
 * built from fixed bone lengths, so tweening angles keeps limbs the right size.
 *
 * Angles are degrees: 0 = up, 90 = right (the way the figure faces), 180 = down.
 * Torso and legs are absolute. Arms and head are relative to the torso.
 * Canvas is 200×200, floor at y = 185.
 */

export type Joint =
  | 'hip' | 'neck' | 'sh' | 'head' | 'shR' | 'shL' | 'hipR' | 'hipL'
  | 'el' | 'ha' | 'kn' | 'an' | 'to' | 'el2' | 'ha2' | 'kn2' | 'an2' | 'to2';
export type Pt3 = [number, number, number];
export type Pt = [number, number];

export interface Pose {
  /** Pin this joint to (x, y); everything else hangs off it. */
  at: [Joint, number, number];
  torso: number;
  head?: number;
  arm: [number, number];
  arm2?: [number, number];
  leg: [number, number, number?];
  leg2?: [number, number, number?];
  /** Shrug: raise the shoulders by this many px. */
  lift?: number;
  /** Swing both arms out to the sides by this many degrees (side-view moves), e.g. a chest fly. */
  spread?: number;
}

export type Prop =
  // side outline (M/L/H/V/Z only), drawn at each z; machine frames are drawn dashed
  | { kind: 'path'; d: string; w?: number; z?: number[]; machine?: boolean }
  | { kind: 'zbar'; at: Pt; half: number; w?: number } // a bar running across the body (pull-up bar)
  | { kind: 'cable'; from: Pt; to: Joint }
  // weight stack standing on the floor at x: the cable runs from the plates over the route's pulleys to the joint,
  // and the plates rise as the cable is pulled out
  | { kind: 'stack'; x: number; route: Pt[]; to: Joint }
  // machine pad or handle across the body that moves with a joint (shifted by off)
  | { kind: 'roller'; at: Joint; off?: Pt; half: number };

export interface Move {
  view?: 'side' | 'front';
  poses: Pose[];
  props?: Prop[];
  /** Joints that hold the weight (barbell plate, dumbbell, kettlebell). */
  grip?: Joint[];
  /** ms to move between poses / pause at each pose (defaults: one controlled rep). */
  tempo?: number;
  hold?: number;
  /** Starting view angle, when the side (or front) view hides the motion. */
  yaw?: number;
  /** Which way is the effort (0: pose 0 -> 1). Worked out from the weight's path when missing. */
  effort?: 0 | 1;
}

export const BONES = { torso: 50, head: 17, upper: 28, fore: 26, thigh: 40, shin: 40, foot: 12 };

const rad = (a: number) => (a * Math.PI) / 180;
/** Unit vector for an angle in the side plane (x forward, y down) or the front plane (z sideways). */
const dir = (a: number, plane: 'side' | 'front'): Pt3 =>
  plane === 'side' ? [Math.sin(rad(a)), -Math.cos(rad(a)), 0] : [0, -Math.cos(rad(a)), Math.sin(rad(a))];
const add = (p: Pt3, a: number, len: number, plane: 'side' | 'front'): Pt3 => {
  const d = dir(a, plane);
  return [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
};

/**
 * 3D joint positions for a pose. x = forward, y = down, z = the body's right side.
 * Side-view moves bend limbs in the x/y plane; front-view moves bend them sideways (z/y).
 */
export function solve(p: Pose, view: 'side' | 'front' = 'side'): Record<Joint, Pt3> {
  const plane = view;
  const front = view === 'front';
  const arm2 = p.arm2 ?? (front ? [-p.arm[0], -p.arm[1]] : p.arm);
  const leg2 = p.leg2 ?? (front ? [-p.leg[0], -p.leg[1], p.leg[2]] : p.leg);
  const hip: Pt3 = [0, 0, 0];
  const neck = add(hip, p.torso, BONES.torso, plane);
  const sh: Pt3 = [neck[0], neck[1] - (p.lift ?? 0), 0];
  const head = add(neck, p.torso + (p.head ?? 0), BONES.head, plane);
  const shR: Pt3 = [sh[0], sh[1], 14];
  const shL: Pt3 = [sh[0], sh[1], -14];
  const hipR: Pt3 = [0, 0, 8];
  const hipL: Pt3 = [0, 0, -8];
  // arms tilt out of the side plane toward their own side by `spread`
  const sp = front ? 0 : rad(p.spread ?? 0);
  const limb = (from: Pt3, a: number, len: number, side: 1 | -1): Pt3 => {
    const d = dir(a, plane);
    return [from[0] + d[0] * Math.cos(sp) * len, from[1] + d[1] * Math.cos(sp) * len, from[2] + (d[2] * Math.cos(sp) + side * Math.sin(sp)) * len];
  };
  const el = limb(shR, p.torso + p.arm[0], BONES.upper, 1);
  const ha = limb(el, p.torso + p.arm[1], BONES.fore, 1);
  const el2 = limb(shL, p.torso + arm2[0], BONES.upper, -1);
  const ha2 = limb(el2, p.torso + arm2[1], BONES.fore, -1);
  const kn = add(hipR, p.leg[0], BONES.thigh, plane);
  const an = add(kn, p.leg[1], BONES.shin, plane);
  const kn2 = add(hipL, leg2[0], BONES.thigh, plane);
  const an2 = add(kn2, leg2[1], BONES.shin, plane);
  // feet always point forward; front-view moves ignore the foot angle
  const to = add(an, front ? 90 : (p.leg[2] ?? 90), BONES.foot, 'side');
  const to2 = add(an2, front ? 90 : (leg2[2] ?? 90), BONES.foot, 'side');
  const j = { hip, neck, sh, head, shR, shL, hipR, hipL, el, ha, kn, an, to, el2, ha2, kn2, an2, to2 } as Record<Joint, Pt3>;
  const [name, x, y] = p.at;
  const dx = x - j[name][0];
  const dy = y - j[name][1];
  for (const k in j) {
    const q = j[k as Joint];
    j[k as Joint] = [q[0] + dx, q[1] + dy, q[2]];
  }
  return j;
}

/** Orthographic camera turned `yaw` degrees around the vertical axis through x = 100. */
export function project([x, y, z]: Pt3, yaw: number): { x: number; y: number; depth: number } {
  const c = Math.cos(rad(yaw));
  const s = Math.sin(rad(yaw));
  return { x: 100 + (x - 100) * c + z * s, y, depth: -(x - 100) * s + z * c };
}

/** Line segments of a prop outline written with absolute M/L/H/V/Z commands. */
export function pathSegments(d: string): [Pt, Pt][] {
  const segs: [Pt, Pt][] = [];
  let cur: Pt = [0, 0];
  let startPt: Pt = [0, 0];
  for (const [, cmd, args] of d.matchAll(/([MLHVZ])([^MLHVZ]*)/g)) {
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    const next: Pt =
      cmd === 'H' ? [n[0], cur[1]] : cmd === 'V' ? [cur[0], n[0]] : cmd === 'Z' ? startPt : [n[0], n[1]];
    if (cmd === 'M') startPt = next;
    else segs.push([cur, next]);
    cur = next;
  }
  return segs;
}

/**
 * Blend two poses (same anchor joint assumed). Angles turn the short way round,
 * so 358° → 2° is a 4° nudge, not a full spin.
 */
export function blend(a: Pose, b: Pose, t: number): Pose {
  const l = (x: number, y: number) => x + (y - x) * t;
  const turn = (x: number, y: number) => x + ((((y - x) % 360) + 540) % 360 - 180) * t;
  const la = <T extends (number | undefined)[]>(x: T, y: T) => x.map((v, i) => (v === undefined ? y[i] : turn(v, (y[i] ?? v) as number))) as T;
  return {
    at: [a.at[0], l(a.at[1], b.at[1]), l(a.at[2], b.at[2])],
    torso: turn(a.torso, b.torso),
    head: turn(a.head ?? 0, b.head ?? 0),
    arm: la(a.arm, b.arm),
    // a pose without its own second limb uses the first one (side view)
    arm2: a.arm2 || b.arm2 ? la(a.arm2 ?? a.arm, b.arm2 ?? b.arm) : undefined,
    leg: la(a.leg, b.leg),
    leg2: a.leg2 || b.leg2 ? la(a.leg2 ?? a.leg, b.leg2 ?? b.leg) : undefined,
    lift: l(a.lift ?? 0, b.lift ?? 0),
    spread: l(a.spread ?? 0, b.spread ?? 0),
  };
}

// ---------- building blocks ----------
// stretches breathe slowly in and out of the position
const SLOW = { tempo: 2600, hold: 700 };
// static holds: a slow, even sway (no push phase)
const HOLD = { tempo: 1400, hold: 500 };
const STAND: Pose = { at: ['an', 100, 183], torso: 0, arm: [180, 180], leg: [180, 180, 90] };
const s = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });
const W = [-12, 12]; // furniture half-width either side of the body
const BENCH: Prop = { kind: 'path', d: 'M22 142 H150 M40 142 V183 M135 142 V183', w: 8, z: W };
const SEAT: Prop = { kind: 'path', d: 'M60 146 H112 M86 146 V183', w: 8, z: W };
// bar across the body, hung from the ceiling so it still reads from the side
const BAR_Y = 4;
const BAR_HIGH: Prop[] = [{ kind: 'zbar', at: [112, BAR_Y], half: 50, w: 5 }, { kind: 'path', d: 'M112 4 V-28', w: 3, z: [-50, 50] }];
// hanging with knees bent behind, so the feet stay off the floor
const HANG = (p: Partial<Pose> = {}): Pose => ({ at: ['ha', 112, BAR_Y], torso: 0, arm: [5, 0], leg: [172, 240, 120], ...p });
// machines are drawn dashed, like the cable; seated machines share a seat
const M_SEAT: Prop = { kind: 'path', d: 'M62 149 H110 M86 149 V183', w: 6, z: W, machine: true };
const SEATED = (p: Partial<Pose>): Pose => ({ at: ['hip', 84, 143], torso: 0, arm: [180, 180], leg: [90, 180, 90], ...p });
const WALL: Prop = { kind: 'path', d: 'M156 -28 V183', w: 4, z: [-30, 30] };

// Lying on a bench, head to the right.
const LIE = (arm: [number, number]): Pose => ({ at: ['hip', 70, 135], torso: 90, arm, leg: [258, 180, 270] });
// Lying on the floor, head to the right.
const FLOOR = (p: Partial<Pose>): Pose => ({ at: ['hip', 85, 179], torso: 90, head: 340, arm: [180, 0], leg: [268, 268, 0], ...p });

export const MOVES: Record<string, Move> = {
  // ----- legs -----
  squat: {
    poses: [s({ arm: [235, 30] }), s({ torso: 40, arm: [235, 30], leg: [100, 205, 90] })],
    grip: ['sh'],
  },
  frontSquat: {
    poses: [s({ arm: [160, 20] }), s({ torso: 22, arm: [160, 20], leg: [100, 205, 90] })],
    grip: ['ha'],
  },
  jumpSquat: {
    poses: [
      s({ arm: [170, 170] }),
      s({ torso: 40, arm: [130, 130], leg: [100, 205, 90] }),
      s({ at: ['an', 100, 165], arm: [200, 200], leg: [180, 180, 150] }),
    ],
  },
  lunge: {
    poses: [
      s({ at: ['an', 115, 183], leg2: [180, 180, 90] }),
      s({ at: ['an', 115, 183], leg: [95, 180, 90], leg2: [211, 265, 120] }),
    ],
    grip: ['ha'],
  },
  stepUp: {
    poses: [
      s({ at: ['an', 128, 150], leg: [140, 190, 90], leg2: [195, 180, 90] }),
      s({ at: ['an', 128, 150], leg: [180, 180, 90], leg2: [195, 220, 150] }),
    ],
    props: [{ kind: 'path', d: 'M108 153 H168 V185 H108 Z', w: 4, z: [-22, 22] }],
    grip: ['ha'],
  },
  legPress: {
    poses: [
      { at: ['hip', 70, 140], torso: 300, arm: [180, 170], leg: [25, 125, 30] },
      { at: ['hip', 70, 140], torso: 300, arm: [180, 170], leg: [60, 60, 330] },
    ],
    props: [
      { kind: 'path', d: 'M30 100 L72 148 H96', w: 6, z: W, machine: true },
      { kind: 'path', d: 'M112 146 L168 70', w: 3, z: [-24, 24], machine: true }, // sled rails
      { kind: 'roller', at: 'to', off: [-2, 2], half: 24 }, // foot plate
    ],
  },
  legExtension: {
    poses: [
      { at: ['hip', 80, 140], torso: 355, arm: [175, 175], leg: [90, 180, 90] },
      { at: ['hip', 80, 140], torso: 355, arm: [175, 175], leg: [90, 95, 0] },
    ],
    props: [
      { ...SEAT, machine: true },
      { kind: 'path', d: 'M74 146 V90', w: 6, z: W, machine: true },
      { kind: 'roller', at: 'an', off: [3, -2], half: 20 },
      { kind: 'stack', x: 26, route: [[26, 60], [34, 178], [100, 178]], to: 'an' },
    ],
  },
  legCurl: {
    poses: [
      { at: ['hip', 95, 134], torso: 90, arm: [170, 80], leg: [270, 270, 180] },
      { at: ['hip', 95, 134], torso: 90, arm: [170, 80], leg: [270, 15, 90] },
    ],
    props: [{ kind: 'path', d: 'M40 142 H170 M60 142 V183 M150 142 V183', w: 6, z: W, machine: true }, { kind: 'roller', at: 'an', off: [0, -6], half: 20 }],
  },
  calfRaise: {
    poses: [s({ at: ['to', 112, 183] }), s({ at: ['to', 112, 183], leg: [180, 180, 125] })],
    grip: ['ha'],
  },
  seatedCalf: {
    poses: [
      { at: ['to', 125, 183], torso: 5, arm: [160, 120], leg: [90, 180, 90] },
      { at: ['to', 125, 183], torso: 5, arm: [160, 120], leg: [90, 180, 125] },
    ],
    props: [{ kind: 'path', d: 'M55 141 H95 M75 141 V183', w: 6, z: W, machine: true }, { kind: 'roller', at: 'kn', off: [0, -6], half: 20 }],
  },
  hinge: {
    poses: [s({}), s({ torso: 62, arm: [118, 118], leg: [145, 195, 90] })],
    grip: ['ha'],
  },
  goodMorning: {
    poses: [s({ arm: [235, 30] }), s({ torso: 75, arm: [235, 30], leg: [160, 190, 90] })],
    grip: ['sh'],
  },
  swing: {
    poses: [s({ torso: 55, arm: [125, 125], leg: [145, 195, 90] }), s({ torso: -5, arm: [95, 95] })],
    grip: ['ha'],
  },
  hipThrust: {
    poses: [
      { at: ['sh', 58, 132], torso: 300, arm: [150, 100], leg: [70, 178, 90] },
      { at: ['sh', 58, 132], torso: 268, arm: [150, 100], leg: [109, 188, 90] },
    ],
    props: [{ kind: 'path', d: 'M20 136 H62 M30 136 V183', w: 8, z: W }],
    grip: ['hip'],
  },
  gluteBridge: {
    poses: [
      { at: ['sh', 55, 176], torso: 262, head: 18, arm: [188, 188], leg: [44, 186, 90] },
      { at: ['sh', 55, 176], torso: 228, head: 62, arm: [222, 222], leg: [87, 186, 90] },
    ],
  },
  kickback: {
    poses: [
      s({ at: ['an2', 95, 183], torso: 20, arm: [160, 140], leg: [180, 180, 90], leg2: [180, 180, 90] }),
      s({ at: ['an2', 95, 183], torso: 20, arm: [160, 140], leg: [225, 220, 150], leg2: [180, 180, 90] }),
    ],
    props: [{ kind: 'stack', x: 188, route: [[188, 60], [175, 178]], to: 'an' }],
  },
  abduction: {
    view: 'front',
    effort: 0,
    poses: [s({ arm: [160, 160] }), s({ arm: [160, 160], leg: [140, 140, 140] })],
  },
  // ----- push -----
  bench: { poses: [LIE([270, 270]), LIE([135, 270])], props: [BENCH], grip: ['ha'] },
  incline: {
    poses: [
      { at: ['hip', 70, 136], torso: 58, arm: [302, 302], leg: [100, 180, 90] },
      { at: ['hip', 70, 136], torso: 58, arm: [150, 302], leg: [100, 180, 90] },
    ],
    props: [{ kind: 'path', d: 'M50 142 H100 M60 142 L105 106 M75 142 V183', w: 8, z: W }],
    grip: ['ha'],
  },
  // arms open out to the sides
  fly: { poses: [LIE([270, 270]), { ...LIE([270, 285]), spread: 80 }], props: [BENCH], grip: ['ha'] },
  skull: { poses: [LIE([270, 270]), LIE([255, 20])], props: [BENCH], grip: ['ha'] },
  pushUp: {
    // hands and toes stay planted; angles solved so the body stays one straight line
    poses: [
      { at: ['ha', 150, 183], torso: 71, arm: [113, 103], leg: [251, 251, 161] },
      { at: ['ha', 150, 183], torso: 86, arm: [179, 47], leg: [266, 266, 176] },
    ],
  },
  dip: {
    poses: [
      { at: ['ha', 112, 90], torso: 5, arm: [175, 175], leg: [170, 260, 190] },
      { at: ['ha', 112, 90], torso: 18, arm: [237, 102], leg: [165, 255, 190] },
    ],
    props: [{ kind: 'path', d: 'M80 92 H150 M140 92 V183', w: 6, z: [-22, 22] }],
  },
  benchDip: {
    poses: [
      { at: ['ha', 60, 132], torso: 0, arm: [190, 190], leg: [129, 137, 90] },
      { at: ['ha', 60, 132], torso: 5, arm: [256, 138], leg: [79, 148, 90] },
    ],
    props: [{ kind: 'path', d: 'M20 138 H72 M30 138 V183 M64 138 V183', w: 8, z: W }],
  },
  press: {
    poses: [s({ arm: [150, 15] }), s({ arm: [5, 0] })],
    grip: ['ha'],
  },
  lateral: {
    view: 'front',
    poses: [s({ arm: [172, 172] }), s({ arm: [95, 100] })],
    grip: ['ha', 'ha2'],
  },
  frontRaise: { poses: [s({}), s({ arm: [90, 90] })], grip: ['ha'] },
  uprightRow: { poses: [s({}), s({ arm: [115, 225] })], grip: ['ha'] },
  shrug: { poses: [s({}), s({ lift: 8 })], grip: ['ha'] },
  pushdown: {
    poses: [s({ torso: 10, arm: [165, 55] }), s({ torso: 10, arm: [165, 165] })],
    props: [{ kind: 'stack', x: 160, route: [[160, 20], [130, 20]], to: 'ha' }],
  },
  tricepKickback: {
    poses: [
      s({ torso: 60, arm: [180, 120], leg: [160, 190, 90] }),
      s({ torso: 60, arm: [180, 180], leg: [160, 190, 90] }),
    ],
    grip: ['ha'],
  },
  overheadExt: { poses: [s({ arm: [5, 200] }), s({ arm: [5, 0] })], grip: ['ha'] },
  // ----- pull -----
  pullUp: {
    poses: [HANG(), HANG({ torso: 5, arm: [160, 15] })],
    props: BAR_HIGH,
  },
  pulldown: {
    poses: [
      { at: ['hip', 90, 140], torso: 350, arm: [10, 10], leg: [90, 180, 90] },
      { at: ['hip', 90, 140], torso: 345, arm: [175, 25], leg: [90, 180, 90] },
    ],
    props: [{ ...SEAT, machine: true }, { kind: 'stack', x: 160, route: [[160, 10], [100, 10]], to: 'ha' }],
  },
  straightArm: {
    poses: [s({ torso: 30, arm: [30, 30], leg: [165, 190, 90] }), s({ torso: 30, arm: [150, 150], leg: [165, 190, 90] })],
    props: [{ kind: 'stack', x: 188, route: [[188, 20]], to: 'ha' }],
  },
  row: {
    poses: [s({ torso: 70, arm: [110, 110], leg: [160, 190, 90] }), s({ torso: 70, arm: [178, 112], leg: [160, 190, 90] })],
    grip: ['ha'],
  },
  cableRow: {
    poses: [
      { at: ['hip', 65, 150], torso: 15, arm: [75, 75], leg: [85, 95, 0] },
      { at: ['hip', 65, 150], torso: 0, arm: [200, 90], leg: [85, 95, 0] },
    ],
    props: [{ kind: 'path', d: 'M30 157 H95', w: 6, z: W, machine: true }, { kind: 'stack', x: 190, route: [[190, 70], [178, 130]], to: 'ha' }],
  },
  facePull: {
    poses: [s({ arm: [70, 70] }), s({ arm: [290, 40] })],
    props: [{ kind: 'stack', x: 190, route: [[190, 40]], to: 'ha' }],
  },
  curl: { poses: [s({}), s({ arm: [172, 15] })], grip: ['ha'] },
  // ----- core -----
  // hands behind the head
  crunch: { poses: [FLOOR({ arm: [300, 60], leg: [320, 210, 270] }), FLOOR({ torso: 62, head: 0, arm: [300, 60], leg: [320, 210, 270] })] },
  sitUp: { poses: [FLOOR({ arm: [300, 60], leg: [320, 210, 270] }), FLOOR({ torso: 15, head: 0, arm: [300, 60], leg: [320, 210, 270] })] },
  bicycle: {
    ...{ tempo: 900, hold: 200 },
    poses: [
      FLOOR({ torso: 70, arm: [240, 20], leg: [30, 290, 0], leg2: [290, 280, 0] }),
      FLOOR({ torso: 70, arm: [240, 20], leg: [290, 280, 0], leg2: [30, 290, 0] }),
    ],
  },
  russianTwist: {
    ...{ tempo: 900, hold: 200 },
    poses: [
      { at: ['hip', 85, 178], torso: 25, arm: [110, 60], leg: [55, 125, 90] },
      { at: ['hip', 85, 178], torso: 25, arm: [150, 110], leg: [55, 125, 90] },
    ],
    grip: ['ha'],
  },
  vUp: {
    poses: [
      FLOOR({ arm: [0, 0], leg: [268, 268, 270] }),
      FLOOR({ torso: 35, arm: [265, 265], leg: [320, 320, 320] }),
    ],
  },
  legRaise: {
    poses: [FLOOR({ arm: [180, 180], leg: [265, 265, 0] }), FLOOR({ arm: [180, 180], leg: [355, 355, 270] })],
  },
  hangingLegRaise: {
    poses: [HANG(), HANG({ leg: [88, 88, 0] })],
    props: BAR_HIGH,
  },
  plank: {
    ...HOLD,
    poses: [
      { at: ['el', 140, 181], torso: 82, arm: [98, 8], leg: [262, 262, 172] },
      { at: ['el', 140, 181], torso: 82, head: 352, arm: [98, 8], leg: [262, 262, 172] },
    ],
  },
  deadBug: {
    poses: [
      FLOOR({ arm: [270, 270], leg: [0, 270, 270], leg2: [0, 270, 270], arm2: [270, 270] }),
      FLOOR({ arm: [355, 355], leg: [0, 270, 270], leg2: [265, 265, 0], arm2: [270, 270] }),
    ],
  },
  abWheel: {
    poses: [
      { at: ['kn', 60, 180], torso: 35, arm: [145, 145], leg: [178, 270, 250] },
      { at: ['kn', 60, 180], torso: 80, arm: [20, 20], leg: [125, 270, 250] },
    ],
    grip: ['ha'],
  },
  mountainClimber: {
    ...{ tempo: 500, hold: 80 },
    poses: [
      // hips level with the shoulders so the driving knee clears the floor all the way through
      { at: ['ha', 150, 183], torso: 88, arm: [92, 92], leg: [150, 300, 150], leg2: [239, 239, 149] },
      { at: ['ha', 150, 183], torso: 88, arm: [92, 92], leg: [239, 239, 149], leg2: [150, 300, 150] },
    ],
  },
  // ----- full body / cardio -----
  burpee: {
    poses: [
      s({ at: ['an', 70, 183] }),
      s({ at: ['an', 70, 183], torso: 50, arm: [130, 130], leg: [100, 205, 90] }),
      { at: ['an', 50, 171.7], torso: 71, arm: [113, 103], leg: [251, 251, 161] },
      s({ at: ['an', 70, 172], arm: [0, 0], leg: [180, 180, 150] }),
    ],
  },
  jumpingJack: {
    ...{ tempo: 550, hold: 120 },
    view: 'front',
    poses: [s({ arm: [172, 172] }), s({ at: ['an', 112, 183], arm: [20, 15], leg: [160, 165, 140] })],
  },
  // ----- calisthenics progressions (angles solved so hands/feet land on the floor, wall or bar) -----
  wallPushUp: {
    poses: [
      { at: ['an', 44, 183], torso: 24, arm: [80, 64], leg: [204, 204, 90] },
      { at: ['an', 44, 183], torso: 37, arm: [90, 337], leg: [217, 217, 90] },
    ],
    props: [WALL],
  },
  inclinePushUp: {
    poses: [
      { at: ['an', 62, 183], torso: 39, arm: [143, 125], leg: [219, 219, 90] },
      { at: ['an', 62, 183], torso: 62, arm: [234, 121], leg: [242, 242, 90] },
    ],
    props: [{ kind: 'path', d: 'M128 137 H178 V183 M128 137 V183', w: 4, z: [-22, 22] }],
  },
  kneePushUp: {
    poses: [
      { at: ['ha', 146, 183], torso: 56, arm: [131, 113], leg: [236, 270, 300] },
      { at: ['ha', 146, 183], torso: 76, arm: [185, 65], leg: [256, 270, 300] },
    ],
  },
  deadHang: {
    ...HOLD,
    poses: [HANG({ lift: 6 }), HANG({ torso: 3, arm: [3, 0], lift: 6 })],
    props: BAR_HIGH,
  },
  scapPull: {
    // shoulders shrugged to the ears, then pulled down: the body rises a little with straight arms
    poses: [HANG({ lift: 9 }), HANG({ lift: 0 })],
    props: BAR_HIGH,
  },
  invertedRow: {
    poses: [
      { at: ['an', 25, 178], torso: 82, arm: [257, 272], leg: [262, 262, 350] },
      { at: ['an', 25, 178], torso: 69, arm: [218, 345], leg: [249, 249, 340] },
    ],
    props: [{ kind: 'zbar', at: [140, 107], half: 50, w: 5 }, { kind: 'path', d: 'M140 107 V183', w: 4, z: [-50, 50] }],
  },
  airSquat: {
    poses: [s({ arm: [90, 90] }), s({ torso: 40, arm: [50, 50], leg: [100, 205, 90] })],
  },
  chairSquat: {
    poses: [s({ arm: [90, 90] }), s({ torso: 35, arm: [55, 55], leg: [100, 205, 90] })],
    props: [SEAT],
  },
  pistol: {
    poses: [
      s({ arm: [90, 90], leg2: [150, 150, 60] }),
      s({ torso: 45, arm: [45, 45], leg: [75, 210, 90], leg2: [90, 90, 0] }),
    ],
  },
  hollowHold: {
    ...HOLD,
    poses: [
      FLOOR({ torso: 70, arm: [10, 10], leg: [290, 290, 290] }),
      FLOOR({ torso: 73, arm: [8, 8], leg: [287, 287, 287] }),
    ],
  },
  hangingKneeRaise: {
    poses: [HANG(), HANG({ leg: [85, 175, 100] })],
    props: BAR_HIGH,
  },
  lSit: {
    ...HOLD,
    poses: [
      { at: ['ha', 110, 158], torso: 0, arm: [180, 180], leg: [90, 90, 20] },
      { at: ['ha', 110, 158], torso: 3, arm: [177, 177], leg: [94, 94, 24] },
    ],
    props: [{ kind: 'path', d: 'M94 160 H126 M100 160 V183 M120 160 V183', w: 5, z: [-14, 14] }],
  },
  pikePushUp: {
    poses: [
      { at: ['ha', 140, 183], torso: 125, arm: [17, 27], leg: [203, 203, 90] },
      { at: ['ha', 140, 183], torso: 135, arm: [321, 77], leg: [221, 221, 90] },
    ],
  },
  wallHandstand: {
    ...HOLD,
    poses: [
      { at: ['ha', 100, 183], torso: 180, arm: [0, 0], leg: [0, 0, 270] },
      { at: ['ha', 100, 183], torso: 182, arm: [358, 358], leg: [2, 2, 270] },
    ],
    props: [{ kind: 'path', d: 'M86 -20 V183', w: 4, z: [-30, 30] }],
  },
  handstand: {
    ...HOLD,
    // small balance sway
    poses: [
      { at: ['ha', 100, 183], torso: 178, arm: [2, 2], leg: [356, 356, 270] },
      { at: ['ha', 100, 183], torso: 182, arm: [358, 358], leg: [4, 4, 270] },
    ],
  },
  handstandPushUp: {
    poses: [
      { at: ['ha', 100, 183], torso: 180, arm: [0, 0], leg: [0, 0, 270] },
      { at: ['ha', 100, 183], torso: 180, arm: [304, 64], leg: [0, 0, 270] },
    ],
    props: [{ kind: 'path', d: 'M86 -20 V183', w: 4, z: [-30, 30] }],
  },
  carry: {
    ...{ tempo: 650, hold: 0 },
    poses: [s({ leg: [155, 185, 90], leg2: [205, 200, 90] }), s({ leg: [205, 200, 90], leg2: [155, 185, 90] })],
    grip: ['ha'],
  },

  // ----- machines (seated / sled versions of the free-weight moves) -----
  chestPressMachine: {
    poses: [SEATED({ torso: 350, arm: [201, 58] }), SEATED({ torso: 350, arm: [121, 95] })],
    props: [
      M_SEAT,
      { kind: 'path', d: 'M76 146 L67 94', w: 6, z: [-12, 12], machine: true }, // back pad
      { kind: 'roller', at: 'ha', half: 22 },
      { kind: 'stack', x: 30, route: [[30, 40], [64, 84]], to: 'ha' },
    ],
  },
  pecDeck: {
    yaw: 300, // the arms close sideways: start from the front three-quarter view
    poses: [SEATED({ arm: [100, 10], spread: 80 }), SEATED({ arm: [100, 10], spread: 8 })],
    props: [
      M_SEAT,
      { kind: 'path', d: 'M77 146 V88', w: 6, z: [-12, 12], machine: true },
      { kind: 'stack', x: 30, route: [[30, 40], [44, 70]], to: 'el' },
    ],
  },
  pressMachine: {
    poses: [SEATED({ arm: [123, 318] }), SEATED({ arm: [350, 20] })],
    props: [
      M_SEAT,
      { kind: 'path', d: 'M77 146 V88', w: 6, z: [-12, 12], machine: true },
      { kind: 'roller', at: 'ha', half: 22 },
      { kind: 'stack', x: 30, route: [[30, 30], [70, 150]], to: 'ha' },
    ],
  },
  // back on a sled that leans back 20 degrees; feet stay on the plate
  hackSquat: {
    poses: [
      { at: ['an', 118, 183], torso: 340, arm: [200, 330], leg: [139, 152, 90] },
      { at: ['an', 118, 183], torso: 340, arm: [200, 330], leg: [76, 189, 90] },
    ],
    props: [
      { kind: 'path', d: 'M43 59 L82 165 L88 183', w: 4, z: [-20, 20], machine: true }, // sled rails
      { kind: 'roller', at: 'sh', off: [0, -6], half: 18 }, // shoulder pads
    ],
  },

  // ----- stretches: ease into the stretch, breathe out of it a little (slow tempo) -----
  armCircles: {
    poses: [s({ arm: [350, 350] }), s({ arm: [90, 90] }), s({ arm: [180, 180] }), s({ arm: [260, 260] })],
    tempo: 650,
    hold: 0,
  },
  legSwings: {
    poses: [
      s({ at: ['an2', 100, 183], arm: [95, 95], arm2: [170, 170], leg: [132, 140, 90], leg2: [180, 180, 90] }),
      s({ at: ['an2', 100, 183], arm: [95, 95], arm2: [170, 170], leg: [218, 212, 110], leg2: [180, 180, 90] }),
    ],
    tempo: 750,
    hold: 80,
  },
  // heel pulled to the glute, the near hand holds the ankle
  quadStretch: {
    poses: [
      { at: ['an2', 100, 183], torso: 0, arm: [214, 212], arm2: [150, 140], leg: [200, 330, 300], leg2: [180, 180, 90] },
      { at: ['an2', 100, 183], torso: 4, arm: [216, 214], arm2: [150, 140], leg: [212, 342, 300], leg2: [180, 180, 90] },
    ],
    ...SLOW,
  },
  forwardFold: { poses: [s({ torso: 90, arm: [90, 90] }), s({ torso: 118, arm: [62, 62] })], ...SLOW },
  // back knee down, hips sink forward
  hipFlexor: {
    poses: [
      { at: ['kn2', 90, 179], torso: 0, arm: [142, 144], leg: [94, 176, 90], leg2: [180, 270, 300] },
      { at: ['kn2', 90, 179], torso: 352, arm: [145, 147], leg: [93, 197, 90], leg2: [202, 270, 300] },
    ],
    ...SLOW,
  },
  // hands on the wall, back heel pressed down
  calfWall: {
    poses: [
      { at: ['an2', 70, 183], torso: 14, arm: [81, 79], leg: [157, 169, 90], leg2: [198, 198, 90] },
      { at: ['an2', 70, 183], torso: 26, arm: [117, 19], leg: [144, 203, 90], leg2: [210, 210, 90] },
    ],
    props: [{ kind: 'path', d: 'M170 -28 V183', w: 4, z: [-30, 30] }],
    ...SLOW,
  },
  childsPose: {
    poses: [
      { at: ['kn', 112, 180], torso: 68, head: 30, arm: [44, 58], leg: [100, 270, 270] },
      { at: ['kn', 112, 180], torso: 76, head: 30, arm: [33, 36], leg: [100, 270, 270] },
    ],
    ...SLOW,
  },
  // back rounds (head tucks), then arches (head lifts); hands and knees stay put
  catCow: {
    poses: [
      { at: ['kn', 60, 180], torso: 70, head: 40, arm: [104, 106], leg: [180, 270, 270] },
      { at: ['kn', 60, 180], torso: 78, head: 320, arm: [86, 113], leg: [180, 270, 270] },
    ],
    ...SLOW,
  },
  cobra: {
    poses: [
      { at: ['hip', 90, 178], torso: 70, head: 350, arm: [158, 25], leg: [268, 268, 270] },
      { at: ['hip', 90, 178], torso: 48, head: 330, arm: [150, 67], leg: [268, 268, 270] },
    ],
    ...SLOW,
  },
  // hands and feet planted; knees soften, then hips push back and the legs straighten
  downDog: {
    poses: [
      { at: ['ha', 150, 183], torso: 149, arm: [0, 0], leg: [205, 207, 70] },
      { at: ['ha', 150, 183], torso: 137, arm: [0, 0], leg: [200, 198, 70] },
    ],
    ...SLOW,
  },
  seatedFold: {
    poses: [
      { at: ['hip', 55, 176], torso: 25, head: 20, arm: [105, 107], leg: [90, 90, 10] },
      { at: ['hip', 55, 176], torso: 58, head: 20, arm: [34, 88], leg: [90, 90, 10] },
    ],
    ...SLOW,
  },
  kneeHug: {
    poses: [
      { at: ['hip', 85, 179], torso: 90, head: 340, arm: [245, 174], leg: [40, 240, 220] },
      { at: ['hip', 85, 179], torso: 90, head: 340, arm: [226, 188], leg: [18, 215, 220] },
    ],
    ...SLOW,
  },
  // forearm on a door frame behind, step through
  doorwayChest: {
    poses: [
      { at: ['an2', 96, 183], torso: 0, arm: [277, 316], arm2: [175, 170], leg: [164, 166, 90], leg2: [190, 190, 90] },
      { at: ['an2', 96, 183], torso: 10, arm: [281, 283], arm2: [175, 170], leg: [158, 160, 90], leg2: [190, 190, 90] },
    ],
    props: [{ kind: 'path', d: 'M62 -28 V183', w: 4, z: [-30, 30] }],
    ...SLOW,
  },
  // front view: right arm across the chest, the left hand pulls it in
  crossBody: {
    view: 'front',
    poses: [s({ arm: [238, 238], arm2: [139, 268] }), s({ arm: [252, 252], arm2: [158, 300] })],
    ...SLOW,
  },
  // right hand behind the head, the left hand eases the elbow back
  tricepsStretch: {
    view: 'front',
    poses: [s({ arm: [350, 190], arm2: [349, 99] }), s({ arm: [340, 200], arm2: [338, 98] })],
    ...SLOW,
  },
  sideBend: {
    view: 'front',
    poses: [
      s({ torso: 350, arm: [355, 345], arm2: [205, 150], leg: [168, 180, 90] }),
      s({ torso: 335, arm: [350, 335], arm2: [205, 150], leg: [168, 180, 90] }),
    ],
    ...SLOW,
  },
};

