import type { WorkoutLog } from '../types';

/** Monday 00:00 of the week containing `d`. */
export function weekStart(d: Date): Date {
  const m = new Date(d);
  m.setHours(0, 0, 0, 0);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}

/**
 * Number of consecutive weeks (Mon–Sun) with at least one workout.
 * The current week only breaks the streak once it's over, so an empty
 * Monday doesn't reset it.
 */
export function weekStreak(logs: WorkoutLog[], now = new Date()): number {
  const weeks = new Set(logs.map((l) => weekStart(new Date(l.date)).getTime()));
  const cur = weekStart(now);
  let streak = weeks.has(cur.getTime()) ? 1 : 0;
  const w = new Date(cur);
  for (;;) {
    w.setDate(w.getDate() - 7);
    if (!weeks.has(w.getTime())) break;
    streak++;
  }
  return streak;
}
