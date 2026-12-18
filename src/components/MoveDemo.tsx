import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { blend, MOVES, pathSegments, project, solve, type Joint, type Move, type Pose, type Pt3 } from '../data/moves';
import type { Equip } from '../data/tutorials';

// Motion: one rep = move (eased) + short hold at each end, like a controlled tempo.
export const MOVE_MS = 1100;
export const HOLD_MS = 450;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3; // arriving at a chosen view angle
const SNAP_MS = 420;

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wrap = (a: number) => ((a % 360) + 360) % 360;

export function poseAt(move: Move, ms: number): Pose {
  const n = move.poses.length;
  const go = move.tempo ?? MOVE_MS;
  const hold = move.hold ?? HOLD_MS;
  const step = go + hold;
  const i = Math.floor(ms / step) % n;
  const t = Math.max(0, (ms % step) - hold) / go;
  return blend(move.poses[i], move.poses[(i + 1) % n], easeInOut(t));
}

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
}: {
  move: string;
  equip: Equip;
  label: string;
  thumb?: boolean;
  bare?: boolean;
}) {
  const move = MOVES[key];
  const home = move?.view === 'front' ? 270 : 20; // slight 3/4 angle so depth reads at a glance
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
  const pose = thumb ? move.poses[Math.min(1, move.poses.length - 1)] : ghost ? move.poses[move.poses.length - 1] : poseAt(move, ms);

  return (
    <div className={'move-demo-wrap' + (thumb ? ' thumb' : '')}>
      <svg
        className={'move-demo' + (thumb ? '' : ' spinnable')}
        viewBox="-10 -30 220 222"
        role="img"
        aria-label={thumb ? `${label}` : `Animation of ${label}. Drag or use the arrow keys to turn the figure. Space pauses.`}
        {...svgProps}
      >
        <ellipse cx={100} cy={188} rx={62} ry={7} className="md-shadow" />
        {ghost && <g opacity={0.3}>{figure(move, move.poses[0], equip, yaw)}</g>}
        {figure(move, pose, equip, yaw)}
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
export function figure(move: Move, pose: Pose, equip: Equip, yaw: number): ReactNode {
  const j = solve(pose, move.view);
  const P = (p: Pt3) => project(p, yaw);
  const items: Item[] = [];
  let k = 0;
  const seg = (a: Pt3, b: Pt3, cls: string, w?: number) => {
    const pa = P(a);
    const pb = P(b);
    items.push({
      key: k,
      depth: (pa.depth + pb.depth) / 2,
      node: <line key={k++} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} className={cls} style={w ? { strokeWidth: w } : undefined} />,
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
      for (const [a, b] of pathSegments(pr.d)) for (const z of zs) seg([a[0], a[1], z], [b[0], b[1], z], 'md-prop', pr.w);
      if (zs.length > 1)
        for (const [a] of pathSegments(pr.d)) seg([a[0], a[1], zs[0]], [a[0], a[1], zs[zs.length - 1]], 'md-prop', 3);
    } else if (pr.kind === 'zbar') {
      seg([pr.at[0], pr.at[1], -pr.half], [pr.at[0], pr.at[1], pr.half], 'md-prop', pr.w);
      // round ends: seen end-on from the side, the bar shows as a circle
      for (const z of [-pr.half, pr.half]) disc([pr.at[0], pr.at[1], z], 4.5, 'md-barend');
    } else {
      seg([pr.from[0], pr.from[1], 0], j[pr.to], 'md-cable');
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
