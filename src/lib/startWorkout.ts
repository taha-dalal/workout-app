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
  opts: { sets?: number; reps?: number; routineDayId?: string } = {},
): ActiveWorkout {
  return {
    startedAt: new Date().toISOString(),
    routineDayId: opts.routineDayId,
    title,
    entries: exerciseIds.map((exerciseId) => newEntry(exerciseId, logs, opts.sets, opts.reps)),
  };
}

export function newEntry(exerciseId: string, logs: WorkoutLog[], sets = 3, reps = 10) {
  const prev = lastTime(logs, exerciseId);
  return {
    exerciseId,
    sets: Array.from({ length: sets }, (_, i) => ({
      weight: prev[i]?.weight ?? prev[prev.length - 1]?.weight ?? 0,
      reps: prev[i]?.reps ?? reps,
      done: false,
    })),
  };
}

export const routineWorkout = (day: RoutineDay, logs: WorkoutLog[]) =>
  startWorkout(day.name, day.exerciseIds, logs, {
    sets: day.targetSets,
    reps: day.targetReps,
    routineDayId: day.id,
  });

/** A workout aimed at the muscles trained least in the last 7 days. */
export function suggestedWorkout(logs: WorkoutLog[], exercises: Exercise[], target: number) {
  const s = suggest(coverage(logs, exercises, daysAgo(7)), exercises, target);
  if (s.length === 0) return null;
  return startWorkout(
    s.map((x) => cap(x.muscle)).join(' + '),
    [...new Set(s.flatMap((x) => x.exercises.slice(0, 2).map((e) => e.id)))],
    logs,
  );
}

/** A quick workout for one muscle. */
export function muscleWorkout(muscle: MuscleGroup, logs: WorkoutLog[], exercises: Exercise[]) {
  const ids = exercises.filter((e) => e.primary.includes(muscle)).slice(0, 3).map((e) => e.id);
  return startWorkout(`${cap(muscle)} workout`, ids, logs);
}
