import { MUSCLES, type Exercise, type MuscleGroup, type WorkoutLog } from '../types';

export type Coverage = Record<MuscleGroup, number>;

export const emptyCoverage = (): Coverage =>
  Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Coverage;

/**
 * Sets per muscle for workouts on or after `since`.
 * Each set counts 1 for a primary muscle and 0.5 for a secondary muscle.
 */
export function coverage(
  logs: WorkoutLog[],
  exercises: Exercise[],
  since: Date,
  until?: Date,
): Coverage {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const result = emptyCoverage();
  for (const log of logs) {
    const d = new Date(log.date);
    if (d < since || (until && d >= until)) continue;
    for (const entry of log.entries) {
      const ex = byId.get(entry.exerciseId);
      if (!ex) continue;
      const sets = entry.sets.length;
      for (const m of ex.primary) result[m] += sets;
      for (const m of ex.secondary) result[m] += sets * 0.5;
    }
  }
  return result;
}

export const daysAgo = (n: number, now = new Date()) => {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  return d;
};
