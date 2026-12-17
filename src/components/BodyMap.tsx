import { useId } from 'react';
import type { MuscleGroup } from '../types';
import type { Coverage } from '../lib/coverage';
import { BACK, FRONT, HEAD, SILHOUETTE, type MusclePath } from '../data/bodyPaths';
import { cap } from '../store';

/** 0 sets → grey. Otherwise orange (a little) → green (target reached). */
export function heatColor(sets: number, target: number) {
  if (sets <= 0) return 'var(--muscle-none)';
  const ratio = Math.min(1, sets / target);
  return `hsl(${Math.round(30 + ratio * 100)}, 75%, ${48 + ratio * 4}%)`;
}

/**
 * Body figure(s), each muscle colored by how much it was trained, or by `colorOf` if given.
 * Pass `onSelect` to make muscles tappable.
 */
export default function BodyMap({
  cov,
  target,
  colorOf,
  side,
  selected,
  onSelect,
  small,
}: {
  cov: Coverage;
  target: number;
  colorOf?: (m: MuscleGroup) => string;
  side?: 'front' | 'back';
  selected?: MuscleGroup | null;
  onSelect?: (m: MuscleGroup) => void;
  small?: boolean;
}) {
  const id = useId().replace(/:/g, '');

  const muscles = (paths: MusclePath[]) =>
    paths.map((p, i) => {
      const glow = !colorOf && cov[p.muscle] >= target;
      return (
        <g
          key={i}
          className={'muscle' + (glow ? ' done' : '') + (selected === p.muscle ? ' selected' : '') + (onSelect ? ' tappable' : '')}
          onClick={onSelect ? () => onSelect(p.muscle) : undefined}
        >
          <title>{cap(p.muscle)}</title>
          <path d={p.d} style={{ fill: colorOf ? colorOf(p.muscle) : heatColor(cov[p.muscle], target) }} />
          <path d={p.d} fill={`url(#sheen${id})`} pointerEvents="none" />
        </g>
      );
    });

  const figure = (paths: MusclePath[], label: string) => {
    const half = (
      <>
        <path d={SILHOUETTE} style={{ fill: 'var(--skin)', stroke: 'var(--skin)' }} strokeWidth={1} />
        {muscles(paths)}
      </>
    );
    return (
      <figure key={label}>
        <svg viewBox="0 0 200 400" role="img" aria-label={`${label} of body`}>
          <defs>
            <linearGradient id={`sheen${id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity="0.22" />
            </linearGradient>
          </defs>
          <ellipse cx={HEAD.cx} cy={HEAD.cy} rx={HEAD.rx} ry={HEAD.ry} style={{ fill: 'var(--skin)' }} />
          {half}
          <g transform="translate(200 0) scale(-1 1)">{half}</g>
        </svg>
        {!small && !side && <figcaption>{label}</figcaption>}
      </figure>
    );
  };

  return (
    <div className={'bodymap' + (small ? ' small' : '') + (side ? ' single' : '')}>
      {side !== 'back' && figure(FRONT, 'Front')}
      {side !== 'front' && figure(BACK, 'Back')}
    </div>
  );
}

export function Legend({ items }: { items: [color: string, label: string][] }) {
  return (
    <div className="legend">
      {items.map(([c, l]) => (
        <span key={l}><i style={{ background: c }} /> {l}</span>
      ))}
    </div>
  );
}
