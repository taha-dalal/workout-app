import type { RoutineDay } from '../types';
import { uid } from '../storage';

type Template = { name: string; exerciseIds: string[] };

const T: Record<string, Template> = {
  fbA: { name: 'Full Body A', exerciseIds: ['squat', 'bench-press', 'barbell-row', 'lateral-raise', 'db-curl', 'plank'] },
  fbB: { name: 'Full Body B', exerciseIds: ['deadlift', 'db-shoulder-press', 'lat-pulldown', 'lunge', 'tricep-pushdown', 'calf-raise'] },
  fbC: { name: 'Full Body C', exerciseIds: ['leg-press', 'db-bench', 'cable-row', 'rdl', 'hammer-curl', 'hanging-leg-raise'] },
  upA: { name: 'Upper Body A', exerciseIds: ['bench-press', 'barbell-row', 'ohp', 'lat-pulldown', 'db-curl', 'tricep-pushdown'] },
  upB: { name: 'Upper Body B', exerciseIds: ['incline-bench', 'db-row', 'db-shoulder-press', 'face-pull', 'hammer-curl', 'skull-crusher'] },
  loA: { name: 'Lower Body A', exerciseIds: ['squat', 'rdl', 'leg-press', 'leg-curl', 'calf-raise', 'crunch'] },
  loB: { name: 'Lower Body B', exerciseIds: ['deadlift', 'bulgarian-split-squat', 'leg-extension', 'hip-thrust', 'seated-calf-raise', 'hanging-leg-raise'] },
  push: { name: 'Push Day', exerciseIds: ['bench-press', 'ohp', 'incline-bench', 'lateral-raise', 'tricep-pushdown', 'overhead-tri-ext'] },
  pull: { name: 'Pull Day', exerciseIds: ['lat-pulldown', 'barbell-row', 'cable-row', 'face-pull', 'barbell-curl', 'hammer-curl'] },
  legs: { name: 'Leg Day', exerciseIds: ['squat', 'rdl', 'leg-press', 'leg-curl', 'calf-raise', 'plank'] },
};

/** days-per-week → list of [template, weekdays] (0 = Sun) */
const SCHEDULES: Record<number, [Template, number[]][]> = {
  2: [[T.fbA, [1]], [T.fbB, [4]]],
  3: [[T.fbA, [1]], [T.fbB, [3]], [T.fbC, [5]]],
  4: [[T.upA, [1]], [T.loA, [2]], [T.upB, [4]], [T.loB, [5]]],
  5: [[T.push, [1]], [T.pull, [2]], [T.legs, [3]], [T.upA, [5]], [T.loA, [6]]],
  6: [[T.push, [1, 4]], [T.pull, [2, 5]], [T.legs, [3, 6]]],
};

export const PRESET_INFO: Record<number, string> = {
  2: 'Full body, twice a week',
  3: 'Full body, 3 different workouts',
  4: 'Upper body / lower body',
  5: 'Push, pull, legs, upper, lower',
  6: 'Push, pull, legs, twice each',
};

export function buildPreset(daysPerWeek: number): RoutineDay[] {
  return SCHEDULES[daysPerWeek].map(([t, weekdays]) => ({
    id: uid(),
    name: t.name,
    weekdays,
    exerciseIds: [...t.exerciseIds],
    targetSets: 3,
    targetReps: 10,
  }));
}
