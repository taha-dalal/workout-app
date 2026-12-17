import { MUSCLES, type Exercise, type MuscleGroup } from '../types';
import type { Coverage } from './coverage';

export interface Suggestion {
  muscle: MuscleGroup;
  sets: number;
  target: number;
  exercises: Exercise[];
}

/**
 * Muscles furthest below the weekly target, most neglected first,
 * each with up to 3 exercises that train it as a primary muscle.
 */
export function suggest(
  cov: Coverage,
  exercises: Exercise[],
  target: number,
  limit = 3,
): Suggestion[] {
  return MUSCLES.filter((m) => cov[m] < target)
    .sort((a, b) => cov[a] - cov[b])
    .slice(0, limit)
    .map((muscle) => ({
      muscle,
      sets: cov[muscle],
      target,
      exercises: exercises.filter((e) => e.primary.includes(muscle)).slice(0, 3),
    }));
}
