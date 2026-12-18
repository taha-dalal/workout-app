import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { blend, MOVES, pathSegments, project, solve, type Joint, type Move, type Pose, type Prop, type Pt3 } from '../data/moves';
import type { Equip } from '../data/tutorials';
import type { MuscleGroup } from '../types';

export type Muscles = { primary: MuscleGroup[]; secondary: MuscleGroup[] };

// Motion: one rep = move (eased) + short hold at each end, like a controlled tempo.
export const MOVE_MS = 1100;
export const HOLD_MS = 450;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3; // arriving at a chosen view angle
const SNAP_MS = 420;

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wrap = (a: number) => ((a % 360) + 360) % 360;

// Lifting tempo for two-pose moves: lower under control, short pause, push fast, squeeze at the top.
const LIFT = { push: 800, top: 500, lower: 1500, bottom: 250 };
const dist = (a: Pt3, b: Pt3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const avgY = (j: Record<Joint, Pt3>, keys: Joint[]) => keys.reduce((n, k) => n + j[k][1], 0) / keys.length;

/**
 * Which way is the effort: 0 = going from pose 0 to pose 1 is the push, 1 = coming back is.
 * Against a cable or weight stack: the way that pulls it out. Otherwise: the way that lifts
 * the weight (or, with no weight, the body) up.
 */
export function effortDir(move: Move): 0 | 1 {
  if (move.effort !== undefined) return move.effort;
  const [a, b] = move.poses.map((p) => solve(p, move.view));
  const line = move.props?.find((p) => p.kind === 'cable' || p.kind === 'stack');
  if (line && (line.kind === 'cable' || line.kind === 'stack')) {
    const from: Pt3 = line.kind === 'cable' ? [...line.from, 0] : [...line.route[line.route.length - 1], 0];
    return dist(from, b[line.to]) > dist(from, a[line.to]) ? 0 : 1;
  }
  const keys = move.grip?.length ? move.grip : (Object.keys(a) as Joint[]);
  return avgY(b, keys) < avgY(a, keys) ? 0 : 1;
}

/** Uses the lifting tempo: plain two-pose moves without their own timing. */
const lifting = (move: Move) => move.poses.length === 2 && move.tempo === undefined;

/** One full loop of the animation, in ms. */
export function cycleMs(move: Move): number {
  if (lifting(move)) return LIFT.push + LIFT.top + LIFT.lower + LIFT.bottom;
  return move.poses.length * ((move.tempo ?? MOVE_MS) + (move.hold ?? HOLD_MS));
}

/** The pose at time `ms`, and how hard the muscles are working right then (0-1). */
export function phaseAt(move: Move, ms: number): { pose: Pose; effort: number } {
  if (lifting(move)) {
    const [p0, p1] = move.poses;
    const e = effortDir(move);
    // start at pose 0: either the bottom (effort comes first) or the top (lowering comes first)
    const steps: [Pose, Pose, number, number][] =
      e === 0
        ? [[p0, p0, LIFT.bottom, 0], [p0, p1, LIFT.push, 1], [p1, p1, LIFT.top, 0.5], [p1, p0, LIFT.lower, 0.25]]
        : [[p0, p0, LIFT.top, 0.5], [p0, p1, LIFT.lower, 0.25], [p1, p1, LIFT.bottom, 0], [p1, p0, LIFT.push, 1]];
    let t = ms % cycleMs(move);
    for (const [a, b, len, effort] of steps) {
      if (t < len) return { pose: a === b ? a : blend(a, b, easeInOut(t / len)), effort };
      t -= len;
    }
    return { pose: p0, effort: 0 };
  }
  const n = move.poses.length;
  const go = move.tempo ?? MOVE_MS;
  const hold = move.hold ?? HOLD_MS;
  const step = go + hold;
  const i = Math.floor(ms / step) % n;
  const t = Math.max(0, (ms % step) - hold) / go;
  return { pose: blend(move.poses[i], move.poses[(i + 1) % n], easeInOut(t)), effort: 0.5 };
}

export const poseAt = (move: Move, ms: number): Pose => phaseAt(move, ms).pose;

const VIEWS = [
  { label: 'Front', yaw: 270 },
  { label: 'Side', yaw: 0 },
  { label: 'Back', yaw: 90 },
] as const;

/**
 * Animated 3D stick figure showing a movement.
 * `thumb` renders one still frame (for lists); otherwise it plays and can be spun around.
 * `bare` plays without the play / view controls (the stretch player has its own).
 */
export default function MoveDemo({
  move: key,
  equip,
  label,
  thumb,
  bare,
  muscles,
}: {
  move: string;
  equip: Equip;
  label: string;
  thumb?: boolean;
  bare?: boolean;
  /** Working muscles glow on the figure (brighter during the push). */
  muscles?: Muscles;
}) {
  const move = MOVES[key];
  const home = move?.yaw ?? (move?.view === 'front' ? 270 : 20); // slight 3/4 angle so depth reads at a glance
  const [yaw, setYaw] = useState(home);
  const [ms, setMs] = useState(0);
  const [playing, setPlaying] = useState(() => !thumb && !reducedMotion());
  const snap = useRef<number | null>(null); // running "turn to view" animation
  const drag = useRef<{ x: number; yaw: number } | null>(null);

  // Rep loop. Pausing keeps the current frame.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      if (last !== null) setMs((m) => m + Math.max(0, now - last!));
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  useEffect(() => () => cancelSnap(), []);
  const cancelSnap = () => {
    if (snap.current !== null) cancelAnimationFrame(snap.current);
    snap.current = null;
  };

  /** Turn to an angle: eased, interruptible, instant with reduced motion. */
  const turnTo = (target: number) => {
    cancelSnap();
    const from = yaw;
    let delta = wrap(target - from);
    if (delta > 180) delta -= 360; // shortest way round
    if (reducedMotion()) return setYaw(wrap(target));
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / SNAP_MS);
      setYaw(wrap(from + delta * easeOut(t)));
      snap.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    snap.current = requestAnimationFrame(step);
  };

  if (!move) return null;

  const svgProps = thumb
    ? {}
    : {
        tabIndex: 0,
        onPointerDown: (e: PointerEvent<SVGSVGElement>) => {
          cancelSnap();
          drag.current = { x: e.clientX, yaw };
          e.currentTarget.setPointerCapture(e.pointerId);
        },
        onPointerMove: (e: PointerEvent) => {
          if (drag.current) setYaw(wrap(drag.current.yaw + (e.clientX - drag.current.x) * 0.9));
        },
        onPointerUp: () => (drag.current = null),
        onPointerCancel: () => (drag.current = null),
        onKeyDown: (e: KeyboardEvent) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            cancelSnap();
            setYaw((y) => wrap(y + (e.key === 'ArrowRight' ? 15 : -15)));
          } else if (e.key === ' ') {
            e.preventDefault();
            setPlaying((p) => !p);
          }
        },
      };

  // Reduced motion and paused at the very start: show start (faded) and end pose together.
  const ghost = !thumb && !playing && ms === 0 && move.poses.length > 1;
  const now = phaseAt(move, ms);
  const pose = thumb ? move.poses[Math.min(1, move.poses.length - 1)] : ghost ? move.poses[move.poses.length - 1] : now.pose;
  const effort = thumb || ghost ? 0.5 : now.effort;

  return (
    <div className={'move-demo-wrap' + (thumb ? ' thumb' : '')}>
      <svg
        className={'move-demo' + (thumb ? '' : ' spinnable') + (muscles && !thumb ? ' has-glow' : '')}
        viewBox="-10 -30 220 222"
        role="img"
        aria-label={thumb ? `${label}` : `Animation of ${label}. Drag or use the arrow keys to turn the figure. Space pauses.`}
        {...svgProps}
      >
        {shadow(move, pose, yaw)}
        {ghost && <g opacity={0.3}>{figure(move, move.poses[0], equip, yaw)}</g>}
        {figure(move, pose, equip, yaw, muscles && { muscles, effort })}
      </svg>
      {!thumb && !bare && (
        <div className="demo-controls">
          <button
            className="icon-button play"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause animation' : 'Play animation'}
            aria-pressed={playing}
          >
            {playing ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <div className="segmented mini" role="group" aria-label="Viewing angle">
            {VIEWS.map((v) => {
              const on = Math.abs(((wrap(yaw - v.yaw) + 180) % 360) - 180) < 10;
              return (
                <button key={v.label} aria-pressed={on} className={on ? 'on' : ''} onClick={() => turnTo(v.yaw)}>
                  {v.label}
                </button>
              );
            })}
          </div>
          <label className="spin-slider">
            <span className="sr-only">Turn figure</span>
            <input
              type="range"
              min={0}
              max={359}
              value={Math.round(yaw)}
              onChange={(e) => {
                cancelSnap();
                setYaw(Number(e.target.value));
              }}
              aria-valuetext={`${Math.round(yaw)} degrees`}
            />
          </label>
        </div>
      )}
    </div>
  );
}

// ---------- 3D drawing (painter's algorithm: far things first) ----------

type Item = { depth: number; key: number; node: ReactNode };

// exported so the move gallery check can draw frames with the real renderer
export function figure(move: Move, pose: Pose, equip: Equip, yaw: number, glow?: { muscles: Muscles; effort: number }): ReactNode {
  const j = solve(pose, move.view);
  const P = (p: Pt3) => project(p, yaw);
  const items: Item[] = [];
  let k = 0;
  const seg = (a: Pt3, b: Pt3, cls: string, w?: number, nudge = 0, extra?: { opacity: number }) => {
    const pa = P(a);
    const pb = P(b);
    items.push({
      key: k,
      depth: (pa.depth + pb.depth) / 2 + nudge,
      node: <line key={k++} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} className={cls} style={w || extra ? { strokeWidth: w, ...extra } : undefined} />,
    });
  };
  const bone = (a: Joint, b: Joint, cls: string) => seg(j[a], j[b], cls);
  const disc = (c: Pt3, r: number, cls: string) => {
    // a plate faces sideways (its axis runs across the body), so it narrows as you turn to the front
    const p = P(c);
    const rx = Math.max(2.5, r * Math.abs(Math.cos((yaw * Math.PI) / 180)));
    items.push({ key: k, depth: p.depth, node: <ellipse key={k++} cx={p.x} cy={p.y} rx={rx} ry={r} className={cls} /> });
  };
  const ball = (c: Pt3, r: number, cls: string) => {
    const p = P(c);
    items.push({ key: k, depth: p.depth, node: <circle key={k++} cx={p.x} cy={p.y} r={r} className={cls} /> });
  };

  // props
  for (const pr of move.props ?? []) {
    if (pr.kind === 'path') {
      const zs = pr.z ?? [0];
      const cls = pr.machine ? 'md-machine' : 'md-prop';
      for (const [a, b] of pathSegments(pr.d)) for (const z of zs) seg([a[0], a[1], z], [b[0], b[1], z], cls, pr.w);
      if (zs.length > 1)
        for (const [a] of pathSegments(pr.d)) seg([a[0], a[1], zs[0]], [a[0], a[1], zs[zs.length - 1]], cls, 3);
    } else if (pr.kind === 'zbar') {
      seg([pr.at[0], pr.at[1], -pr.half], [pr.at[0], pr.at[1], pr.half], 'md-prop', pr.w);
      // round ends: seen end-on from the side, the bar shows as a circle
      for (const z of [-pr.half, pr.half]) disc([pr.at[0], pr.at[1], z], 4.5, 'md-barend');
    } else if (pr.kind === 'cable') {
      seg([pr.from[0], pr.from[1], 0], j[pr.to], 'md-cable');
    } else if (pr.kind === 'roller') {
      const [ox, oy] = pr.off ?? [0, 0];
      const c = j[pr.at];
      seg([c[0] + ox, c[1] + oy, -pr.half], [c[0] + ox, c[1] + oy, pr.half], 'md-pad');
    } else {
      // weight stack: guide rods, resting plates, and the lifted plates riding up with the cable
      const top = pr.route[0][1];
      const lift = stackLift(move, pr, j);
      for (const dx of [-11, 11]) seg([pr.x + dx, 183, 0], [pr.x + dx, top, 0], 'md-machine');
      seg([pr.x - 11, top, 0], [pr.x + 11, top, 0], 'md-machine');
      for (let i = 0; i < 6; i++) {
        const y = 181 - i * 4.5 - (i >= 3 ? lift : 0);
        seg([pr.x - 9, y, 0], [pr.x + 9, y, 0], i >= 3 ? 'md-plate-lift' : 'md-plate-rest');
      }
      const pts: Pt3[] = [[pr.x, 181 - 5 * 4.5 - lift - 2, 0], ...pr.route.map(([x, y]): Pt3 => [x, y, 0]), j[pr.to]];
      for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], 'md-cable');
    }
  }

  // body: right side in the accent color, left side muted
  bone('hip', 'neck', 'md-torso');
  bone('shL', 'shR', 'md-girdle');
  bone('hipL', 'hipR', 'md-girdle');
  ball(j.head, 11, 'md-head');
  bone('shR', 'el', 'md-limb right');
  bone('el', 'ha', 'md-limb right');
  bone('hipR', 'kn', 'md-limb right');
  bone('kn', 'an', 'md-limb right');
  bone('an', 'to', 'md-foot right');
  bone('shL', 'el2', 'md-limb');
  bone('el2', 'ha2', 'md-limb');
  bone('hipL', 'kn2', 'md-limb');
  bone('kn2', 'an2', 'md-limb');
  bone('an2', 'to2', 'md-foot');

  if (glow) muscleGlow(j, glow, seg);

  // equipment
  const mid = (a: Pt3, b: Pt3): Pt3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  // both hands share one barbell / pair of dumbbells
  const grips = [...new Set((move.grip ?? []).map((g) => (g === 'ha2' ? 'ha' : g)))];
  for (const g of grips) {
    const hands = g === 'ha';
    const c = hands ? mid(j.ha, j.ha2) : j[g];
    if (equip === 'barbell') {
      // bar across the body with a plate on each end
      const a: Pt3 = [c[0], c[1], c[2] - 46];
      const b: Pt3 = [c[0], c[1], c[2] + 46];
      seg(a, b, 'md-bar');
      disc(a, 13, 'md-plate');
      disc(b, 13, 'md-plate');
    } else if (equip === 'dumbbell') {
      for (const h of hands ? [j.ha, j.ha2] : [c]) {
        seg([h[0], h[1], h[2] - 9], [h[0], h[1], h[2] + 9], 'md-bar');
        disc([h[0], h[1], h[2] - 8], 6, 'md-weight');
        disc([h[0], h[1], h[2] + 8], 6, 'md-weight');
      }
    } else if (equip === 'kettlebell') {
      ball([c[0], c[1] + 9, c[2]], 8, 'md-weight');
    } else if (equip === 'cable' && !move.props?.some((p) => p.kind === 'cable' || p.kind === 'stack')) {
      // cable version of a free-weight move: a cable from a low pulley in front
      seg([175, 181, 0], c, 'md-cable');
    } else if (equip === 'wheel') {
      disc([c[0], c[1] + 2, c[2]], 9, 'md-plate');
    }
  }

  // far things first; fade them slightly for depth
  items.sort((a, b) => a.depth - b.depth);
  return items.map((it) => (
    <g key={it.key} opacity={Math.min(1, Math.max(0.55, 0.78 + it.depth / 90))}>
      {it.node}
    </g>
  ));
}

type Seg = (a: Pt3, b: Pt3, cls: string, w?: number, nudge?: number, extra?: { opacity: number }) => void;
type Limb = [Joint, Joint];
const SIDES: { arm: Limb; fore: Limb; thigh: Limb; shin: Limb }[] = [
  { arm: ['shR', 'el'], fore: ['el', 'ha'], thigh: ['hipR', 'kn'], shin: ['kn', 'an'] },
  { arm: ['shL', 'el2'], fore: ['el2', 'ha2'], thigh: ['hipL', 'kn2'], shin: ['kn2', 'an2'] },
];
/**
 * Where each muscle sits: a stretch of a bone (from-to fraction) and which face of it
 * (+1 front, -1 back, 0 all round). Limbs hang down, so their front is +x; the torso points up, so it's flipped.
 */
const MUSCLE_AT: Record<MuscleGroup, { bone: 'torso' | 'arm' | 'fore' | 'thigh' | 'shin'; from: number; to: number; face: number }> = {
  chest: { bone: 'torso', from: 0.6, to: 0.95, face: -1 },
  back: { bone: 'torso', from: 0.35, to: 0.95, face: 1 },
  core: { bone: 'torso', from: 0.08, to: 0.55, face: -1 },
  shoulders: { bone: 'arm', from: 0, to: 0.3, face: 0 },
  biceps: { bone: 'arm', from: 0.3, to: 0.9, face: 1 },
  triceps: { bone: 'arm', from: 0.3, to: 0.9, face: -1 },
  forearms: { bone: 'fore', from: 0.1, to: 0.75, face: 0 },
  glutes: { bone: 'thigh', from: 0, to: 0.3, face: -1 },
  quads: { bone: 'thigh', from: 0.2, to: 0.9, face: 1 },
  hamstrings: { bone: 'thigh', from: 0.2, to: 0.9, face: -1 },
  calves: { bone: 'shin', from: 0.1, to: 0.6, face: -1 },
};

/** Glow on the working muscles, drawn just under the bones so it shows as a bulge; it swells during the push. */
function muscleGlow(j: Record<Joint, Pt3>, { muscles, effort }: { muscles: Muscles; effort: number }, seg: Seg) {
  const lerp = (a: Pt3, b: Pt3, t: number): Pt3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const draw = (m: MuscleGroup, primary: boolean) => {
    const at = MUSCLE_AT[m];
    const bones: Limb[] = at.bone === 'torso' ? [['hip', 'neck']] : SIDES.map((sd) => sd[at.bone as Exclude<typeof at.bone, 'torso'>]);
    for (const [ja, jb] of bones) {
      const a = j[ja];
      const b = j[jb];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const off = 3.5 * at.face;
      const n: Pt3 = [(dy / len) * off, (-dx / len) * off, 0]; // the bone turned a quarter: its front face
      const p = lerp(a, b, at.from);
      const q = lerp(a, b, at.to);
      const shift = (x: Pt3): Pt3 => [x[0] + n[0], x[1] + n[1], x[2] + n[2]];
      const w = (primary ? 11 : 8) * (1 + 0.22 * effort);
      seg(shift(p), shift(q), 'md-glow' + (primary ? '' : ' secondary'), w, -0.01, { opacity: (primary ? 0.55 : 0.32) + 0.4 * effort });
    }
  };
  for (const m of muscles.secondary) draw(m, false);
  for (const m of muscles.primary) draw(m, true);
}

/** Lowest-cable length of a stack over all poses (plates resting), cached per move. */
const restLen = new WeakMap<Move, number>();
function stackLift(move: Move, pr: Extract<Prop, { kind: 'stack' }>, j: Record<Joint, Pt3>) {
  const end = pr.route[pr.route.length - 1];
  const len = (jj: Record<Joint, Pt3>) => Math.hypot(jj[pr.to][0] - end[0], jj[pr.to][1] - end[1], jj[pr.to][2]);
  let rest = restLen.get(move);
  if (rest === undefined) {
    rest = Math.min(...move.poses.map((p) => len(solve(p, move.view))));
    restLen.set(move, rest);
  }
  const room = 181 - 5 * 4.5 - pr.route[0][1] - 6; // keep the plates under the top pulley
  return Math.max(0, Math.min(room, len(j) - rest));
}

/** Soft shadow under the body: follows it as it moves, fades when it leaves the floor. */
export function shadow(move: Move, pose: Pose, yaw: number): ReactNode {
  const pts = Object.values(solve(pose, move.view)).map((p) => ({ ...project(p, yaw), y: p[1] }));
  const xs = pts.map((p) => p.x);
  const low = Math.max(...pts.map((p) => p.y));
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const rx = Math.max(26, Math.min(70, (Math.max(...xs) - Math.min(...xs)) / 2 + 10));
  const lifted = Math.max(0, 183 - low); // feet off the floor (jumps, hangs)
  return <ellipse cx={cx} cy={188} rx={rx * (1 - Math.min(0.4, lifted / 120))} ry={6} className="md-shadow" opacity={Math.max(0.25, 1 - lifted / 90)} />;
}
