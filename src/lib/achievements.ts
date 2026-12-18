/**
 * Badges, worked out from the logs every time (nothing extra is stored), so they can never
 * get out of step with your history and a restored backup brings them back too.
 */
import { BicepsFlexed, CalendarCheck, Crown, Dumbbell, Flame, Flower2, Medal, PersonStanding, Scale, Star, Trophy, Unlock, Zap, type LucideIcon } from 'lucide-react';
import type { Exercise, WeighIn, WorkoutLog } from '../types';
import { MUSCLES } from '../types';
import { calExercise, SKILLS, skillLevel, type CalLog } from '../data/calisthenics';
import type { StretchLog } from '../data/stretches';
import { coverage } from './coverage';
import { isPR, records } from './records';
import { weekStart } from './streak';

export interface AchData {
  logs: WorkoutLog[];
  calLogs: CalLog[];
  stretchLogs: StretchLog[];
  bodyweight: WeighIn[];
  exercises: Exercise[];
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  Icon: LucideIcon;
  /** progress toward `total`; done when progress >= total */
  check: (d: AchData) => { progress: number; total: number };
}

const weekKey = (date: string) => weekStart(new Date(date)).getTime();
const WEEK = 7 * 24 * 3600 * 1000;

/** Longest run of back-to-back weeks with at least one of these dates. */
function bestWeekRun(dates: string[]): number {
  const weeks = [...new Set(dates.map(weekKey))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  weeks.forEach((w, i) => {
    // a week boundary can be 7 days ± 1 hour across daylight-saving changes
    run = i > 0 && Math.abs(w - weeks[i - 1] - WEEK) < 2 * 3600 * 1000 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/** Most muscle groups trained in any one week (Mon-Sun). */
function bestWeekMuscles(d: AchData): number {
  const byWeek = new Map<number, WorkoutLog[]>();
  for (const l of d.logs) byWeek.set(weekKey(l.date), [...(byWeek.get(weekKey(l.date)) ?? []), l]);
  let best = 0;
  for (const ls of byWeek.values()) {
    const cov = coverage(ls, d.exercises, new Date(0));
    best = Math.max(best, MUSCLES.filter((m) => cov[m] > 0).length);
  }
  return best;
}

/** Did any set ever beat what came before it? Replays the history in order. */
function anyPR(logs: WorkoutLog[]): boolean {
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  for (let i = 1; i < sorted.length; i++)
    for (const e of sorted[i].entries) {
      const prev = records(sorted.slice(0, i), e.exerciseId);
      if (e.sets.some((s) => isPR(s, prev))) return true;
    }
  return false;
}

const calReps = (logs: CalLog[]) =>
  logs.reduce((n, l) => n + l.entries.reduce((m, e) => m + (calExercise(e.id)?.hold ? 0 : e.sets.reduce((a, b) => a + b, 0)), 0), 0);

const workouts = (d: AchData) => d.logs.length + d.calLogs.length;
const count = (n: number, total: number) => ({ progress: Math.min(n, total), total });
const yes = (b: boolean) => ({ progress: b ? 1 : 0, total: 1 });

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-workout', title: 'First step', desc: 'Finish your first workout', Icon: Dumbbell, check: (d) => count(workouts(d), 1) },
  { id: 'workouts-10', title: 'Regular', desc: 'Finish 10 workouts', Icon: Medal, check: (d) => count(workouts(d), 10) },
  { id: 'workouts-50', title: 'Dedicated', desc: 'Finish 50 workouts', Icon: Trophy, check: (d) => count(workouts(d), 50) },
  { id: 'workouts-100', title: 'Century', desc: 'Finish 100 workouts', Icon: Crown, check: (d) => count(workouts(d), 100) },
  { id: 'streak-4', title: 'On a roll', desc: 'Train 4 weeks in a row', Icon: Flame, check: (d) => count(bestWeekRun([...d.logs, ...d.calLogs].map((l) => l.date)), 4) },
  { id: 'all-muscles', title: 'Full body', desc: 'Train every muscle group in one week', Icon: PersonStanding, check: (d) => count(bestWeekMuscles(d), MUSCLES.length) },
  { id: 'first-pr', title: 'Record breaker', desc: 'Beat a personal record', Icon: Zap, check: (d) => yes(anyPR(d.logs)) },
  { id: 'cal-reps-100', title: '100 reps', desc: 'Do 100 calisthenics reps', Icon: BicepsFlexed, check: (d) => count(calReps(d.calLogs), 100) },
  { id: 'cal-reps-1000', title: '1,000 reps', desc: 'Do 1,000 calisthenics reps', Icon: BicepsFlexed, check: (d) => count(calReps(d.calLogs), 1000) },
  { id: 'first-step', title: 'Level up', desc: 'Unlock a new calisthenics step', Icon: Unlock, check: (d) => yes(SKILLS.some((s) => skillLevel(s, d.calLogs) > 0)) },
  { id: 'skill-master', title: 'Master', desc: 'Beat every step of one skill', Icon: Crown, check: (d) => yes(SKILLS.some((s) => skillLevel(s, d.calLogs) >= s.levels.length)) },
  { id: 'form-90', title: 'Picture perfect', desc: 'Score 90+ form with the camera coach', Icon: Star, check: (d) => yes(d.calLogs.some((l) => l.entries.some((e) => e.scores?.some((x) => x >= 90)))) },
  { id: 'stretch-5', title: 'Flexible', desc: 'Finish 5 stretch routines', Icon: Flower2, check: (d) => count(d.stretchLogs.length, 5) },
  { id: 'first-weigh-in', title: 'Checked in', desc: 'Log your body weight', Icon: Scale, check: (d) => count(d.bodyweight.length, 1) },
  { id: 'weigh-in-4', title: 'Keeping track', desc: 'Weigh in 4 weeks in a row', Icon: CalendarCheck, check: (d) => count(bestWeekRun(d.bodyweight.map((w) => w.date)), 4) },
];

export const earned = (d: AchData) => new Set(ACHIEVEMENTS.filter((a) => { const r = a.check(d); return r.progress >= r.total; }).map((a) => a.id));

/** Achievements that `after` has and `before` didn't (for the "unlocked" moment). */
export const newlyEarned = (before: AchData, after: AchData) => {
  const had = earned(before);
  const now = earned(after);
  return ACHIEVEMENTS.filter((a) => now.has(a.id) && !had.has(a.id));
};
