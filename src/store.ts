import { createContext, useContext } from 'react';
import type { Exercise, RoutineDay, Settings, WeighIn, WorkoutLog } from './types';
import type { CalLog, CalSession } from './data/calisthenics';
import type { StretchLog } from './data/stretches';

export interface ActiveSet {
  weight: number;
  reps: number;
  done: boolean;
}

export interface ActiveWorkout {
  startedAt: string;
  routineDayId?: string;
  title: string;
  entries: { exerciseId: string; sets: ActiveSet[]; skipped?: boolean; bump?: number }[];
}

export interface Store {
  exercises: Exercise[];
  customExercises: Exercise[];
  setCustomExercises: (f: (x: Exercise[]) => Exercise[]) => void;
  routine: RoutineDay[];
  setRoutine: (f: (x: RoutineDay[]) => RoutineDay[]) => void;
  logs: WorkoutLog[];
  setLogs: (f: (x: WorkoutLog[]) => WorkoutLog[]) => void;
  settings: Settings;
  setSettings: (f: (x: Settings) => Settings) => void;
  active: ActiveWorkout | null;
  setActive: (x: ActiveWorkout | null | ((x: ActiveWorkout | null) => ActiveWorkout | null)) => void;
  /** Calisthenics keeps its own history and session, separate from gym workouts. */
  calLogs: CalLog[];
  setCalLogs: (f: (x: CalLog[]) => CalLog[]) => void;
  calActive: CalSession | null;
  setCalActive: (x: CalSession | null | ((x: CalSession | null) => CalSession | null)) => void;
  stretchLogs: StretchLog[];
  setStretchLogs: (f: (x: StretchLog[]) => StretchLog[]) => void;
  bodyweight: WeighIn[];
  setBodyweight: (f: (x: WeighIn[]) => WeighIn[]) => void;
  /** Start a guided stretch routine (full screen). */
  startStretch: (routineId: string) => void;
}

export const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('StoreContext missing');
  return s;
}

export const DEFAULT_SETTINGS: Settings = { restSeconds: 90, weeklySetTarget: 10, unit: 'lb' };

export const exerciseName = (exercises: Exercise[], id: string) =>
  exercises.find((e) => e.id === id)?.name ?? id;


export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Rough workout length: ~2.5 min per set including rest. */
export const estMinutes = (exerciseCount: number, sets: number) =>
  Math.max(5, Math.round((exerciseCount * sets * 2.5) / 5) * 5);
