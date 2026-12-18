/**
 * The camera coach's brain, with no camera or DOM: feed it one frame of body landmarks at a time
 * and it says what to show and what to say. Pure, so it can be tested with made-up movement.
 */
import { countStep, formCue, newCounter, PARTS, trackParts, triAngle, type Counter, type Lm, type Part, type Track } from './formCheck';

export type Phase = 'find' | 'countdown' | 'go' | 'paused';

export interface CoachView {
  phase: Phase;
  count: number;
  /** Text on screen (also spoken when it changes). */
  cue: string | null;
  /** Skeleton colour. */
  state: 'none' | 'good' | 'bad';
  side: 0 | 1 | null;
  /** Live angle of the moving joint (reps only). */
  angle: number | null;
  /** 0 = start position, 1 = deep enough to count (reps only). */
  depth: number;
  countdown: number | null;
  /** One entry per attempt: counted, or turned back too early. */
  attempts: ('full' | 'short')[];
  goalHit: boolean;
  /** 0-100 grade of the set so far (null until there's something to grade), and its weakest part. */
  score: number | null;
  scoreTip: string | null;
}

export interface Coach {
  track: Track;
  goal: number;
  view: CoachView;
  counter: Counter;
  smooth: number | null;
  /** ms of good hold */
  held: number;
  /** when the body was first seen (find) / last seen (go) */
  seenAt: number | null;
  lostAt: number | null;
  countFrom: number;
  lastT: number;
  lastCue: { text: string; at: number };
  /** keep the current tip on screen until then, so it can be read */
  cueUntil: number;
  /** time tracked with good / bad form during the set (for the score) */
  goodMs: number;
  badMs: number;
  /** reps done faster than TEMPO_MS, and when the last rep (or the set) started */
  fast: number;
  repFrom: number;
}

const FIND_MS = 900; // be fully in view this long before the countdown starts
const LOSE_MS = 1500; // out of view this long during a set = paused
const CUE_REPEAT_MS = 4500;
const CUE_SHOW_MS = 2000;
const TEMPO_MS = 1000; // a rep quicker than this is rushed
/** Score tips: shown, not spoken. */
export const TIPS = { form: 'Watch your form', slow: 'Slow down' };

const WORDS: Record<Part, string> = { sh: 'shoulders', el: 'elbows', wr: 'hands', hip: 'hips', kn: 'knees', an: 'feet' };
export const PHRASES = {
  ready: 'Get into position.',
  whole: 'Step back so your whole body is in view.',
  back: 'Come back into view.',
  go: 'Go!',
  threeMore: 'Three more!',
  twoMore: 'Two more!',
  lastOne: 'Last one!',
  goal: "That's your goal. Great work!",
  halfway: 'Halfway there!',
  tenLeft: 'Ten seconds left!',
  keepGoing: 'Keep going!',
  hold: 'Hold it.',
  see: (p: Part) => `I can't see your ${WORDS[p]}.`,
};

export function newCoach(track: Track, goal: number): Coach {
  return {
    track,
    goal,
    counter: newCounter(),
    smooth: null,
    held: 0,
    seenAt: null,
    lostAt: null,
    countFrom: 0,
    lastT: 0,
    lastCue: { text: '', at: -1e9 },
    cueUntil: 0,
    goodMs: 0,
    badMs: 0,
    fast: 0,
    repFrom: 0,
    view: { phase: 'find', count: 0, cue: PHRASES.whole, state: 'none', side: null, angle: null, depth: 0, countdown: null, attempts: [], goalHit: false, score: null, scoreTip: null },
  };
}

/** Body side facing the camera, sticking with the current one unless the other is clearly better. */
export function pickSide(lms: Lm[], parts: Part[], prev: 0 | 1 | null): 0 | 1 | null {
  const score = (s: 0 | 1) => Math.min(...parts.map((p) => lms[PARTS[p][s]]?.visibility ?? 0));
  const l = score(0);
  const r = score(1);
  if (Math.max(l, r) < 0.5) return null;
  if (prev !== null && [l, r][prev] >= 0.5 && Math.abs(l - r) < 0.15) return prev;
  return l >= r ? 0 : 1;
}

/** Parts that can't be seen on either side. */
export function missingParts(lms: Lm[], parts: Part[]): Part[] {
  return parts.filter((p) => Math.max(lms[PARTS[p][0]]?.visibility ?? 0, lms[PARTS[p][1]]?.visibility ?? 0) < 0.5);
}

/**
 * One camera frame. `lms` undefined = nobody detected. Returns the new coach and what to say, in order
 * (counts first, so a voice can let a count interrupt a cue but not the other way round).
 */
export function step(c: Coach, lms: Lm[] | undefined, t: number, aspect: number): { c: Coach; say: string[] } {
  const say: string[] = [];
  const dt = c.lastT ? Math.min(t - c.lastT, 200) : 0; // a stalled tab shouldn't add seconds to a hold
  const parts = trackParts(c.track);
  const side = lms ? pickSide(lms, parts, c.view.side) : null;
  let v: CoachView = { ...c.view, side };
  let n: Coach = { ...c, lastT: t };

  const cueOut = (text: string | null) => {
    if (!text) {
      if (t >= n.cueUntil) v.cue = null;
      return;
    }
    v.cue = text;
    n.cueUntil = t + CUE_SHOW_MS;
    if (text !== n.lastCue.text || t - n.lastCue.at > CUE_REPEAT_MS) {
      say.push(text);
      n.lastCue = { text, at: t };
    }
  };
  const done = () => {
    Object.assign(v, formScore(n, v));
    return { c: { ...n, view: v }, say };
  };

  // ---------- nobody (fully) in view ----------
  if (side === null) {
    v.state = 'none';
    v.angle = null;
    const miss = lms ? missingParts(lms, parts) : [];
    const msg = lms && miss.length > 0 && miss.length <= 2 ? PHRASES.see(miss[miss.length - 1]) : PHRASES.whole;
    if (v.phase === 'go') {
      n.lostAt ??= t;
      if (t - n.lostAt > LOSE_MS) {
        v.phase = 'paused';
        cueOut(PHRASES.back);
      }
      return done();
    }
    if (v.phase === 'countdown') v.phase = 'find';
    if (v.phase === 'find') n.seenAt = null;
    cueOut(v.phase === 'paused' ? PHRASES.back : msg);
    return done();
  }
  n.lostAt = null;

  const bad = formCue(lms!, c.track.kind === 'hold' ? c.track.form : c.track.form, side, aspect);
  v.state = bad ? 'bad' : 'good';

  // ---------- waiting to start: hands-free countdown ----------
  if (v.phase === 'find') {
    n.seenAt ??= t;
    v.cue = null;
    if (t - n.seenAt >= FIND_MS) {
      v.phase = 'countdown';
      n.countFrom = t;
      v.countdown = 3;
      say.push('3');
    }
    return done();
  }
  if (v.phase === 'countdown') {
    const left = 3 - Math.floor((t - n.countFrom) / 1000);
    if (left !== v.countdown) {
      if (left <= 0) {
        v.phase = 'go';
        v.countdown = null;
        say.push(PHRASES.go);
        n.repFrom = t;
        n.lastCue = { text: PHRASES.go, at: t };
      } else {
        v.countdown = left;
        say.push(String(left));
      }
    }
    if (v.phase === 'countdown') return done();
  }
  if (v.phase === 'paused') v.phase = 'go';

  // ---------- holds: seconds count only while the form is right ----------
  if (c.track.kind === 'hold') {
    if (bad) n.badMs += dt;
    else n.goodMs += dt;
    if (bad) {
      cueOut(bad);
      return done();
    }
    const before = Math.floor(n.held / 1000);
    n.held += dt;
    const s = Math.floor(n.held / 1000);
    v.cue = null;
    if (s !== before) {
      v.count = s;
      const g = c.goal;
      if (g && s === g) {
        v.goalHit = true;
        say.push(PHRASES.goal);
      } else if (g >= 20 && s === g - 10) say.push(PHRASES.tenLeft);
      else if (g >= 20 && s === Math.round(g / 2)) say.push(PHRASES.halfway);
      else if (s % 5 === 0) say.push(String(s));
      if (say.length) n.lastCue = { text: say[say.length - 1], at: t };
    }
    return done();
  }

  // ---------- reps ----------
  const tr = c.track;
  // the start position only matters between reps: at the top of a pull-up the shoulders pass the hands
  const between = n.counter.phase === 'rest' && n.counter.peak === null;
  const pos = between ? formCue(lms!, [tr.pos], side, aspect) : null;
  if (pos || bad) n.badMs += dt;
  else n.goodMs += dt;
  if (pos) {
    v.angle = null;
    v.depth = 0;
    cueOut(pos);
    return done();
  }
  const a = triAngle(lms!, tr.angle, side, aspect);
  n.smooth = n.smooth === null ? a : n.smooth * 0.5 + a * 0.5; // calm the jitter
  v.angle = n.smooth;
  v.depth = Math.max(0, Math.min(1, (tr.rest - n.smooth) / (tr.rest - tr.work)));
  const r = countStep(n.counter, tr, n.smooth);
  n.counter = r.c;
  if (r.event === 'rep') {
    v.count = n.counter.reps;
    v.attempts = [...v.attempts, 'full'];
    if (t - n.repFrom < TEMPO_MS) n.fast++;
    n.repFrom = t;
    say.push(String(v.count));
    const left = c.goal - v.count;
    if (c.goal && left === 0) {
      v.goalHit = true;
      say.push(PHRASES.goal);
    } else if (left === 3) say.push(PHRASES.threeMore);
    else if (left === 1) say.push(PHRASES.lastOne);
    n.lastCue = { text: say[say.length - 1], at: t };
    v.cue = null;
    return done();
  }
  if (r.event === 'short') {
    v.attempts = [...v.attempts, 'short'];
    cueOut(tr.short);
    return done();
  }
  cueOut(bad);
  return done();
}

/**
 * Form score: reps = 40% depth (full vs too-shallow attempts) + 40% form (time with good form)
 * + 20% tempo (reps not rushed); holds = share of the time held with good form.
 */
export function formScore(c: Coach, v: CoachView): { score: number | null; scoreTip: string | null } {
  const tracked = c.goodMs + c.badMs;
  const form = tracked ? c.goodMs / tracked : 1;
  if (c.track.kind === 'hold') {
    if (tracked < 1000) return { score: null, scoreTip: null };
    return { score: Math.round(100 * form), scoreTip: form < 0.9 ? TIPS.form : null };
  }
  if (!v.attempts.length) return { score: null, scoreTip: null };
  const full = v.attempts.filter((a) => a === 'full').length;
  const depth = full / v.attempts.length;
  const tempo = full ? 1 - c.fast / full : 1;
  const parts: [number, string][] = [[depth, c.track.short], [form, TIPS.form], [tempo, TIPS.slow]];
  const [worst, tip] = parts.reduce((a, b) => (b[0] < a[0] ? b : a));
  return { score: Math.round(100 * (0.4 * depth + 0.4 * form + 0.2 * tempo)), scoreTip: worst < 0.9 ? tip : null };
}

/** Every line the coach can say for a track (to fetch voice clips before they're needed). */
export function linesFor(track: Track, goal: number): string[] {
  const rules = track.kind === 'reps' ? [track.pos, ...(track.form ?? [])] : track.form;
  const top = Math.max(goal + 10, 20);
  return [
    ...Object.values(PHRASES).filter((x): x is string => typeof x === 'string'),
    ...(Object.keys(WORDS) as Part[]).map(PHRASES.see),
    ...rules.flatMap((r) => (r ? [r.msg] : [])),
    ...(track.kind === 'reps' ? [track.short] : []),
    ...Array.from({ length: top }, (_, i) => String(i + 1)),
  ];
}

/**
 * Smooths jittery landmarks without lag on fast moves (One Euro filter, per coordinate).
 * shortcut: fixed tuning for 15–60 fps phone cameras; retune minCutoff/beta if it feels laggy.
 */
export function makeSmoother(minCutoff = 1.5, beta = 8, dCutoff = 1) {
  let prev: { x: number[]; dx: number[]; t: number } | null = null;
  const alpha = (cutoff: number, dt: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
  return (lms: Lm[] | undefined, t: number): Lm[] | undefined => {
    if (!lms) return (prev = null), undefined;
    const raw = lms.flatMap((p) => [p.x, p.y]);
    if (!prev || t <= prev.t) {
      prev = { x: raw, dx: raw.map(() => 0), t };
      return lms;
    }
    const dt = (t - prev.t) / 1000;
    const ad = alpha(dCutoff, dt);
    const dx = raw.map((v, i) => ad * ((v - prev!.x[i]) / dt) + (1 - ad) * prev!.dx[i]);
    const x = raw.map((v, i) => {
      const a = alpha(minCutoff + beta * Math.abs(dx[i]), dt);
      return a * v + (1 - a) * prev!.x[i];
    });
    prev = { x, dx, t };
    return lms.map((p, i) => ({ ...p, x: x[i * 2], y: x[i * 2 + 1] }));
  };
}
