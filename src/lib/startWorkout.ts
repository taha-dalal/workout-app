import { cap, type ActiveWorkout } from '../store';
import type { Exercise, MuscleGroup, RoutineDay, WorkoutLog } from '../types';
import { lastTime } from './records';
import { coverage, daysAgo } from './coverage';
import { suggest } from './suggest';

/** Build an in-progress workout, pre-filling weights/reps from the last session. */
export function startWorkout(
  title: string,
  exerciseIds: string[],
  logs: WorkoutLog[],
  opts: { sets?: number; reps?: number; routineDayId?: string; step?: number } = {},
): ActiveWorkout {
  return {
    startedAt: new Date().toISOString(),
    routineDayId: opts.routineDayId,
    title,
    entries: exerciseIds.map((exerciseId) => newEntry(exerciseId, logs, opts.sets, opts.reps, opts.step)),
  };
}

export const weightStep = (unit: string) => (unit === 'kg' ? 2.5 : 5);

/** Pre-fill from last time; if every set hit the target reps, add one weight step. */
export function newEntry(exerciseId: string, logs: WorkoutLog[], sets = 3, reps = 10, step = 5) {
  const prev = lastTime(logs, exerciseId);
  const bump = prev.length >= sets && prev.every((s) => s.weight > 0 && s.reps >= reps) ? step : 0;
  return {
    exerciseId,
    ...(bump ? { bump } : {}),
    sets: Array.from({ length: sets }, (_, i) => ({
      weight: (prev[i]?.weight ?? prev[prev.length - 1]?.weight ?? 0) + bump,
      reps: prev[i]?.reps ?? reps,
      done: false,
    })),
  };
}

export const routineWorkout = (day: RoutineDay, logs: WorkoutLog[], step?: number) =>
  startWorkout(day.name, day.exerciseIds, logs, {
    sets: day.targetSets,
    reps: day.targetReps,
    routineDayId: day.id,
    step,
  });

/** A workout aimed at the muscles trained least in the last 7 days. */
export function suggestedWorkout(logs: WorkoutLog[], exercises: Exercise[], target: number, step?: number) {
  const s = suggest(coverage(logs, exercises, daysAgo(7)), exercises, target);
  if (s.length === 0) return null;
  return startWorkout(
    s.map((x) => cap(x.muscle)).join(' + '),
    [...new Set(s.flatMap((x) => x.exercises.slice(0, 2).map((e) => e.id)))],
    logs,
    { step },
  );
}

/** A quick workout for one muscle. */
export function muscleWorkout(muscle: MuscleGroup, logs: WorkoutLog[], exercises: Exercise[], step?: number) {
  const ids = exercises.filter((e) => e.primary.includes(muscle)).slice(0, 3).map((e) => e.id);
  return startWorkout(`${cap(muscle)} workout`, ids, logs, { step });
}
