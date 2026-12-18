import type { Exercise } from '../types';
import { BUILTIN_EXERCISES, ex, hold } from './exercises';

/*
 * Calisthenics is its own thing: its own exercises, its own logs and its own
 * sessions. Nothing here feeds the gym side (body chart, progress, plan).
 */

/** Steps that only exist in calisthenics (push-up, pull-up etc. are shared with the gym list by name only). */
export const CAL_EXERCISES: Exercise[] = [
  ex('wall-push-up', 'Wall Push-Up', ['chest'], ['triceps', 'shoulders']),
  ex('incline-push-up', 'Incline Push-Up', ['chest'], ['triceps', 'shoulders']),
  ex('knee-push-up', 'Knee Push-Up', ['chest'], ['triceps', 'shoulders']),
  ex('archer-push-up', 'Archer Push-Up', ['chest'], ['triceps', 'shoulders', 'core']),
  ex('one-arm-push-up', 'One-Arm Push-Up', ['chest', 'triceps'], ['shoulders', 'core']),
  hold('dead-hang', 'Dead Hang', ['forearms'], ['back', 'shoulders']),
  ex('scap-pull', 'Scapular Pull', ['back'], ['forearms']),
  ex('inverted-row', 'Inverted Row', ['back'], ['biceps', 'forearms']),
  ex('negative-pull-up', 'Negative Pull-Up', ['back'], ['biceps', 'forearms']),
  ex('chair-squat', 'Chair Squat', ['quads', 'glutes']),
  ex('air-squat', 'Bodyweight Squat', ['quads', 'glutes'], ['hamstrings']),
  ex('pistol-squat', 'Pistol Squat', ['quads', 'glutes'], ['core', 'calves']),
  hold('hollow-hold', 'Hollow Body Hold', ['core']),
  ex('hanging-knee-raise', 'Hanging Knee Raise', ['core'], ['forearms']),
  hold('l-sit', 'L-Sit', ['core'], ['triceps', 'quads']),
  ex('negative-dip', 'Negative Dip', ['triceps', 'chest'], ['shoulders']),
  ex('pike-push-up', 'Pike Push-Up', ['shoulders'], ['triceps']),
  hold('wall-handstand', 'Wall Handstand', ['shoulders'], ['core', 'triceps']),
  hold('handstand', 'Handstand', ['shoulders'], ['core', 'forearms']),
  ex('handstand-push-up', 'Handstand Push-Up', ['shoulders', 'triceps'], ['core']),
];

/** Look up any exercise used by a skill. */
export const calExercise = (id: string): Exercise | undefined =>
  CAL_EXERCISES.find((e) => e.id === id) ?? BUILTIN_EXERCISES.find((e) => e.id === id);

/** A finished calisthenics session: reps (or seconds) per set. */
export interface CalLog {
  id: string;
  date: string;
  /** scores: camera form scores (0-100) of the sets that used the camera coach; missing in older logs */
  entries: { id: string; sets: number[]; scores?: number[] }[];
}

/** A session in progress. */
export interface CalSession {
  startedAt: string;
  title: string;
  entries: { id: string; goal: number; sets: { reps: number; done: boolean; score?: number }[] }[];
}

/** One step of a skill. Beat `goal` reps (or seconds, for holds) in a single set to unlock the next step. */
export interface Level {
  id: string;
  goal: number;
}

export interface Skill {
  id: string;
  name: string;
  blurb: string;
  levels: Level[];
}

/** Bodyweight skill trees, easiest step first, so anyone can start from zero. */
export const SKILLS: Skill[] = [
  {
    id: 'push',
    name: 'Push-Up',
    blurb: 'From the wall to one arm.',
    levels: [
      { id: 'wall-push-up', goal: 20 },
      { id: 'incline-push-up', goal: 15 },
      { id: 'knee-push-up', goal: 15 },
      { id: 'push-up', goal: 15 },
      { id: 'diamond-push-up', goal: 12 },
      { id: 'archer-push-up', goal: 8 },
      { id: 'one-arm-push-up', goal: 5 },
    ],
  },
  {
    id: 'pull',
    name: 'Pull-Up',
    blurb: 'From hanging on to 10 clean pull-ups.',
    levels: [
      { id: 'dead-hang', goal: 30 },
      { id: 'scap-pull', goal: 10 },
      { id: 'inverted-row', goal: 12 },
      { id: 'negative-pull-up', goal: 5 },
      { id: 'chin-up', goal: 8 },
      { id: 'pull-up', goal: 10 },
    ],
  },
  {
    id: 'squat',
    name: 'Squat',
    blurb: 'From a chair to a pistol squat.',
    levels: [
      { id: 'chair-squat', goal: 15 },
      { id: 'air-squat', goal: 20 },
      { id: 'reverse-lunge', goal: 12 },
      { id: 'bulgarian-split-squat', goal: 10 },
      { id: 'pistol-squat', goal: 5 },
    ],
  },
  {
    id: 'core',
    name: 'Core',
    blurb: 'From crunches to an L-sit.',
    levels: [
      { id: 'crunch', goal: 20 },
      { id: 'plank', goal: 45 },
      { id: 'lying-leg-raise', goal: 12 },
      { id: 'hollow-hold', goal: 30 },
      { id: 'hanging-knee-raise', goal: 12 },
      { id: 'hanging-leg-raise', goal: 10 },
      { id: 'l-sit', goal: 15 },
    ],
  },
  {
    id: 'dip',
    name: 'Dip',
    blurb: 'Strong triceps and chest.',
    levels: [
      { id: 'bench-dip', goal: 15 },
      { id: 'negative-dip', goal: 6 },
      { id: 'dips', goal: 10 },
    ],
  },
  {
    id: 'handstand',
    name: 'Handstand',
    blurb: 'From pike push-ups to handstand push-ups.',
    levels: [
      { id: 'pike-push-up', goal: 10 },
      { id: 'wall-handstand', goal: 30 },
      { id: 'handstand', goal: 10 },
      { id: 'handstand-push-up', goal: 5 },
    ],
  },
];

/** Best single set ever logged for an exercise (reps, or seconds for holds). */
export function bestSet(logs: CalLog[], id: string): number {
  let best = 0;
  for (const l of logs) for (const e of l.entries) if (e.id === id) for (const r of e.sets) best = Math.max(best, r);
  return best;
}

/**
 * Where you are on a skill: the step after the hardest goal you have beaten
 * (so someone who can already do push-ups skips wall push-ups). levels.length = mastered.
 */
export function skillLevel(skill: Skill, logs: CalLog[]): number {
  for (let i = skill.levels.length - 1; i >= 0; i--) if (bestSet(logs, skill.levels[i].id) >= skill.levels[i].goal) return i + 1;
  return 0;
}

/** Which skill (and step number) an exercise belongs to. */
export function skillOf(id: string): { skill: Skill; step: number } | undefined {
  for (const skill of SKILLS) {
    const step = skill.levels.findIndex((l) => l.id === id);
    if (step >= 0) return { skill, step };
  }
}

/** A session working on the given steps: 3 sets each, aiming at the goal. */
export const newSession = (title: string, levels: Level[]): CalSession => ({
  startedAt: new Date().toISOString(),
  title,
  entries: levels.map((l) => ({ id: l.id, goal: l.goal, sets: Array.from({ length: 3 }, () => ({ reps: l.goal, done: false })) })),
});
