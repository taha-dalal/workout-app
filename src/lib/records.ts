import type { SetLog, WorkoutLog } from '../types';

/** Estimated one-rep max (Epley). */
export const e1rm = (s: SetLog) =>
  s.reps <= 1 ? s.weight : Math.round(s.weight * (1 + s.reps / 30));

export interface Records {
  maxWeight: number;
  /** best reps achieved at each weight */
  repsAtWeight: Map<number, number>;
  bestE1rm: number;
}

/** Personal records for one exercise across all given logs. */
export function records(logs: WorkoutLog[], exerciseId: string): Records {
  const r: Records = { maxWeight: 0, repsAtWeight: new Map(), bestE1rm: 0 };
  for (const log of logs)
    for (const entry of log.entries) {
      if (entry.exerciseId !== exerciseId) continue;
      for (const s of entry.sets) {
        if (s.reps <= 0) continue;
        r.maxWeight = Math.max(r.maxWeight, s.weight);
        r.repsAtWeight.set(s.weight, Math.max(r.repsAtWeight.get(s.weight) ?? 0, s.reps));
        r.bestE1rm = Math.max(r.bestE1rm, e1rm(s));
      }
    }
  return r;
}

/** Does this set beat the previous records? (heavier weight, or more reps at a weight already lifted) */
export function isPR(set: SetLog, prev: Records): boolean {
  if (set.reps <= 0) return false;
  if (prev.repsAtWeight.size === 0) return false; // first time doing the lift isn't a "PR"
  if (set.weight > prev.maxWeight) return true;
  const best = prev.repsAtWeight.get(set.weight);
  return best !== undefined && set.reps > best;
}

/** Per-workout data points for progress charts. */
export function history(logs: WorkoutLog[], exerciseId: string) {
  return logs
    .filter((l) => l.entries.some((e) => e.exerciseId === exerciseId))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((l) => {
      const sets = l.entries
        .filter((e) => e.exerciseId === exerciseId)
        .flatMap((e) => e.sets)
        .filter((s) => s.reps > 0);
      return {
        date: new Date(l.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        topWeight: Math.max(0, ...sets.map((s) => s.weight)),
        e1rm: Math.max(0, ...sets.map(e1rm)),
      };
    })
    .filter((p) => p.topWeight > 0 || p.e1rm > 0);
}

/** The sets from the most recent workout containing this exercise. */
export function lastTime(logs: WorkoutLog[], exerciseId: string): SetLog[] {
  const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));
  for (const l of sorted) {
    const e = l.entries.find((x) => x.exerciseId === exerciseId);
    if (e && e.sets.length) return e.sets;
  }
  return [];
}
