export const MUSCLES = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
] as const;

export type MuscleGroup = (typeof MUSCLES)[number];

export interface Exercise {
  id: string;
  name: string;
  primary: MuscleGroup[];
  secondary: MuscleGroup[];
  /** Timed hold: the "reps" number is seconds. */
  hold?: boolean;
}

export interface RoutineDay {
  id: string;
  name: string;
  /** 0 = Sunday ... 6 = Saturday */
  weekdays: number[];
  exerciseIds: string[];
  targetSets: number;
  targetReps: number;
}

export interface SetLog {
  weight: number;
  reps: number;
}

export interface WorkoutEntry {
  exerciseId: string;
  sets: SetLog[];
}

export interface WorkoutLog {
  id: string;
  /** ISO timestamp */
  date: string;
  routineDayId?: string;
  entries: WorkoutEntry[];
}

/** One weigh-in (at most one per day). */
export interface WeighIn {
  /** ISO timestamp */
  date: string;
  weight: number;
}

export interface Settings {
  restSeconds: number;
  weeklySetTarget: number;
  unit: 'lb' | 'kg';
  /** Missing in data saved by older versions; treated as 'system'. */
  theme?: 'system' | 'light' | 'dark';
  /** Workouts per week to aim for; missing = the number of planned days. */
  weeklyGoal?: number;
}
