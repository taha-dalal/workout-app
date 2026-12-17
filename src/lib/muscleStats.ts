import { MUSCLES, type Exercise, type MuscleGroup, type WorkoutLog } from '../types';
import { coverage } from './coverage';
import { weekStart } from './streak';

export type Recovery = 'just' | 'recovering' | 'ready';

/** Most recent workout that hit each muscle (primary or secondary), or null. */
export function lastTrained(logs: WorkoutLog[], exercises: Exercise[]): Record<MuscleGroup, Date | null> {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const out = Object.fromEntries(MUSCLES.map((m) => [m, null])) as Record<MuscleGroup, Date | null>;
  for (const log of logs) {
    const d = new Date(log.date);
    for (const entry of log.entries) {
      const ex = byId.get(entry.exerciseId);
      if (!ex || entry.sets.length === 0) continue;
      for (const m of [...ex.primary, ...ex.secondary]) if (!out[m] || d > out[m]!) out[m] = d;
    }
  }
  return out;
}

/** Common 48-hour rule of thumb: under 24h just worked, under 48h recovering, then ready. */
export function recovery(last: Date | null, now = new Date()): Recovery {
  if (!last) return 'ready';
  const h = (now.getTime() - last.getTime()) / 3_600_000;
  return h < 24 ? 'just' : h < 48 ? 'recovering' : 'ready';
}

/** Sets for one muscle in each of the last `n` Monday-start weeks, oldest first. */
export function weeklySets(logs: WorkoutLog[], exercises: Exercise[], muscle: MuscleGroup, n = 4, now = new Date()) {
  const cur = weekStart(now);
  return Array.from({ length: n }, (_, i) => {
    const from = new Date(cur);
    from.setDate(cur.getDate() - 7 * (n - 1 - i));
    const to = new Date(from);
    to.setDate(from.getDate() + 7);
    return coverage(logs, exercises, from, to)[muscle];
  });
}

/** Exercises the user actually did for this muscle (as primary), most sets first. */
export function topExercises(logs: WorkoutLog[], exercises: Exercise[], muscle: MuscleGroup, limit = 3) {
  const counts = new Map<string, number>();
  for (const log of logs)
    for (const e of log.entries) counts.set(e.exerciseId, (counts.get(e.exerciseId) ?? 0) + e.sets.length);
  return exercises
    .filter((e) => e.primary.includes(muscle) && counts.has(e.id))
    .map((e) => ({ exercise: e, sets: counts.get(e.id)! }))
    .sort((a, b) => b.sets - a.sets)
    .slice(0, limit);
}

/** "today", "yesterday", "3 days ago", or null if never. */
export function ago(d: Date | null, now = new Date()): string | null {
  if (!d) return null;
  const days = Math.round((dayStart(now) - dayStart(d)) / 86_400_000); // round: DST days are 23/25h
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
