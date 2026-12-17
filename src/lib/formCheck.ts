/**
 * Rep counting and form cues from body landmarks (MediaPipe Pose, 33 points).
 * Everything here is pure so it can be tested without a camera.
 */

export type Lm = { x: number; y: number; visibility?: number };
export type Part = 'sh' | 'el' | 'wr' | 'hip' | 'kn' | 'an';
type Tri = [Part, Part, Part];

/** MediaPipe indices: [left, right]. */
export const PARTS: Record<Part, [number, number]> = {
  sh: [11, 12],
  el: [13, 14],
  wr: [15, 16],
  hip: [23, 24],
  kn: [25, 26],
  an: [27, 28],
};

export type FormRule =
  | { at: Tri; min?: number; max?: number; msg: string } // joint angle range
  | { level: [Part, Part]; msg: string } // this segment lies flatter than upright
  | { above: [Part, Part]; msg: string }; // first part higher than the second

export interface RepTrack {
  kind: 'reps';
  /** Joint angle that moves during the rep (middle part is the vertex). */
  angle: Tri;
  /** The angle closes during a rep: below `work` at the hard end (bottom of a push-up), above `rest` back at the start. */
  work: number;
  rest: number;
  short: string; // said when a rep doesn't go far enough
  /** Must hold before anything counts (e.g. lying down for push-ups). */
  pos?: FormRule;
  form?: FormRule[];
}

export interface HoldTrack {
  kind: 'hold';
  /** Seconds only count while every rule passes. */
  form: FormRule[];
}

export type Track = RepTrack | HoldTrack;

/** Every track reads the body from the side. */
export const PHONE_TIP = 'Lean your phone on its side a few steps away, so it sees you from the side with your whole body in view.';
const straightBody: FormRule = { at: ['sh', 'hip', 'an'], min: 150, msg: 'Keep your body straight' };
const lyingDown: FormRule = { level: ['sh', 'an'], msg: 'Get down into position' };
const hanging: FormRule = { above: ['wr', 'sh'], msg: 'Grab the bar' };
const upsideDown: FormRule = { above: ['an', 'sh'], msg: 'Kick up into your handstand' };
const elbowPush = (work: number, form?: FormRule[], pos?: FormRule): RepTrack => ({
  kind: 'reps', angle: ['sh', 'el', 'wr'], work, rest: 150, short: 'Go lower', pos, form,
});
const kneeBend = (work: number): RepTrack => ({
  kind: 'reps', angle: ['hip', 'kn', 'an'], work, rest: 160, short: 'Sit lower',
});
const hipFold = (work: number, rest = 155, angle: Tri = ['sh', 'hip', 'an']): RepTrack => ({
  kind: 'reps', angle, work, rest, short: 'Lift higher',
});

/** What the camera watches for each calisthenics animation (keys of MOVES). */
export const TRACKS: Record<string, Track> = {
  pushUp: elbowPush(95, [straightBody], lyingDown),
  inclinePushUp: elbowPush(95, [straightBody]),
  wallPushUp: elbowPush(105, [straightBody]),
  kneePushUp: elbowPush(95, [{ at: ['sh', 'hip', 'kn'], min: 145, msg: 'Keep your hips in line' }], { level: ['sh', 'kn'], msg: 'Get down into position' }),
  pikePushUp: elbowPush(100),
  handstandPushUp: elbowPush(100, undefined, upsideDown),
  dip: elbowPush(95),
  benchDip: elbowPush(100),
  pullUp: { kind: 'reps', angle: ['sh', 'el', 'wr'], work: 75, rest: 145, short: 'Pull higher', pos: hanging },
  invertedRow: { kind: 'reps', angle: ['sh', 'el', 'wr'], work: 90, rest: 145, short: 'Pull your chest to the bar', form: [straightBody] },
  airSquat: kneeBend(100),
  chairSquat: kneeBend(110),
  lunge: kneeBend(105),
  pistol: kneeBend(80),
  crunch: { ...hipFold(110, 125, ['sh', 'hip', 'kn']), short: 'Curl up a bit more' },
  legRaise: hipFold(110),
  hangingLegRaise: { ...hipFold(110), pos: hanging },
  hangingKneeRaise: { ...hipFold(110, 155, ['sh', 'hip', 'kn']), pos: hanging },
  plank: { kind: 'hold', form: [lyingDown, straightBody] },
  hollowHold: { kind: 'hold', form: [lyingDown, { at: ['sh', 'hip', 'an'], min: 135, msg: 'Keep your legs low and long' }] },
  deadHang: { kind: 'hold', form: [hanging, { at: ['sh', 'el', 'wr'], min: 150, msg: 'Keep your arms straight' }] },
  lSit: { kind: 'hold', form: [{ level: ['hip', 'an'], msg: 'Lift your legs out in front' }, { at: ['sh', 'hip', 'an'], max: 115, msg: 'Lift your legs higher' }] },
  wallHandstand: { kind: 'hold', form: [upsideDown, straightBody, { at: ['sh', 'el', 'wr'], min: 150, msg: 'Push the floor away' }] },
  handstand: { kind: 'hold', form: [upsideDown, straightBody, { at: ['sh', 'el', 'wr'], min: 150, msg: 'Push the floor away' }] },
};

/** Angle at b (degrees, 0–180). `aspect` = width / height, since landmarks are normalised. */
export function angle(a: Lm, b: Lm, c: Lm, aspect = 1): number {
  const v = [(a.x - b.x) * aspect, a.y - b.y];
  const w = [(c.x - b.x) * aspect, c.y - b.y];
  const cos = (v[0] * w[0] + v[1] * w[1]) / (Math.hypot(v[0], v[1]) * Math.hypot(w[0], w[1]) || 1);
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

/** The side of the body facing the camera (0 = left, 1 = right), or null if it isn't clearly visible. */
export function visibleSide(lms: Lm[], parts: Part[]): 0 | 1 | null {
  const score = (s: 0 | 1) => Math.min(...parts.map((p) => lms[PARTS[p][s]]?.visibility ?? 0));
  const l = score(0);
  const r = score(1);
  if (Math.max(l, r) < 0.5) return null;
  return l >= r ? 0 : 1;
}

export const triAngle = (lms: Lm[], t: Tri, side: 0 | 1, aspect: number) =>
  angle(lms[PARTS[t[0]][side]], lms[PARTS[t[1]][side]], lms[PARTS[t[2]][side]], aspect);

/** First broken form rule, if any. */
export function formCue(lms: Lm[], rules: (FormRule | undefined)[] = [], side: 0 | 1, aspect: number): string | null {
  const pt = (p: Part) => lms[PARTS[p][side]];
  for (const r of rules) {
    if (!r) continue;
    if ('level' in r) {
      const [a, b] = r.level.map(pt);
      if (Math.abs(a.y - b.y) > Math.abs(a.x - b.x) * aspect) return r.msg;
    } else if ('above' in r) {
      const [a, b] = r.above.map(pt);
      if (a.y >= b.y) return r.msg; // y grows downward
    } else {
      const a = triAngle(lms, r.at, side, aspect);
      if ((r.min !== undefined && a < r.min) || (r.max !== undefined && a > r.max)) return r.msg;
    }
  }
  return null;
}

/** Every body part a track looks at (to check they are all visible). */
export function trackParts(t: Track): Part[] {
  const rules = t.kind === 'reps' ? [t.pos, ...(t.form ?? [])] : t.form;
  const of = (r: FormRule): Part[] => ('level' in r ? r.level : 'above' in r ? r.above : r.at);
  return [...new Set([...(t.kind === 'reps' ? t.angle : []), ...rules.flatMap((r) => (r ? of(r) : []))])];
}

export interface Counter {
  reps: number;
  phase: 'rest' | 'work';
  /** Smallest angle the current attempt reached. */
  peak: number | null;
}

export const newCounter = (): Counter => ({ reps: 0, phase: 'rest', peak: null });

/**
 * Feed one (smoothed) angle. A rep counts when the angle closes to `work` and then
 * opens back to `rest`. Returns 'short' when an attempt turned back halfway.
 */
export function countStep(c: Counter, t: Pick<RepTrack, 'work' | 'rest'>, v: number): { c: Counter; event?: 'rep' | 'short' } {
  if (c.phase === 'work') {
    return v >= t.rest ? { c: { reps: c.reps + 1, phase: 'rest', peak: null }, event: 'rep' } : { c };
  }
  if (v <= t.work) return { c: { ...c, phase: 'work', peak: null } };
  if (v >= t.rest) {
    const halfway = c.peak !== null && c.peak <= (t.work + t.rest) / 2;
    return { c: { ...c, peak: null }, event: halfway ? 'short' : undefined };
  }
  return { c: { ...c, peak: Math.min(c.peak ?? Infinity, v) } };
}
