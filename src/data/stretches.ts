/** Guided stretching: each stretch is a timed hold with its own animation (a key into MOVES). */
export interface Stretch {
  id: string;
  name: string;
  move: string;
  /** One short line shown while you hold it. */
  cue: string;
  /** Seconds to hold (per side, when `sides`). */
  seconds: number;
  sides?: boolean;
}

const st = (id: string, name: string, move: string, cue: string, sides = false): Omit<Stretch, 'seconds'> => ({ id, name, move, cue, ...(sides ? { sides } : {}) });

const BASE = [
  st('arm-circles', 'Arm Circles', 'armCircles', 'Big slow circles. Keep your shoulders down.'),
  st('leg-swings', 'Leg Swings', 'legSwings', 'Swing from the hip. Hold a wall for balance.', true),
  st('quad', 'Standing Quad Stretch', 'quadStretch', 'Knees together, hips pushed forward.', true),
  st('forward-fold', 'Forward Fold', 'forwardFold', 'Let your head and arms hang. Bend your knees if you need to.'),
  st('hip-flexor', 'Kneeling Hip Flexor Stretch', 'hipFlexor', 'Squeeze your glute and ease your hips forward.', true),
  st('calf', 'Calf Stretch', 'calfWall', 'Back leg straight, heel pressed to the floor.', true),
  st('childs-pose', "Child's Pose", 'childsPose', 'Sit back on your heels and reach your arms long.'),
  st('cat-cow', 'Cat-Cow', 'catCow', 'Round your back, then arch it. Move with your breath.'),
  st('cobra', 'Cobra', 'cobra', 'Hips stay down. Lift your chest, shoulders away from your ears.'),
  st('down-dog', 'Downward Dog', 'downDog', 'Push the floor away and press your heels down.'),
  st('seated-fold', 'Seated Forward Fold', 'seatedFold', 'Long back. Reach for your toes without forcing it.'),
  st('knee-hug', 'Knee Hug', 'kneeHug', 'Pull your knees in and relax your lower back.'),
  st('doorway-chest', 'Doorway Chest Stretch', 'doorwayChest', 'Forearm on the frame, step through gently.', true),
  st('cross-body', 'Cross-Body Shoulder Stretch', 'crossBody', 'Pull your arm across, keep the shoulder low.', true),
  st('triceps', 'Overhead Triceps Stretch', 'tricepsStretch', 'Hand behind your head, ease the elbow back.', true),
  st('side-bend', 'Standing Side Bend', 'sideBend', 'Reach up and over. Keep both feet planted.', true),
] as const;

export type StretchId = (typeof BASE)[number]['id'];
const BY_ID = Object.fromEntries(BASE.map((s) => [s.id, s])) as Record<StretchId, Omit<Stretch, 'seconds'>>;

/** One routine step: which stretch and for how long. */
export type RoutineItem = Stretch;
const at = (id: StretchId, seconds: number): RoutineItem => ({ ...BY_ID[id], seconds });

export const STRETCHES = BASE;

export interface StretchRoutine {
  id: string;
  name: string;
  blurb: string;
  items: RoutineItem[];
}

export const STRETCH_ROUTINES: StretchRoutine[] = [
  {
    id: 'wake-up',
    name: 'Wake-up',
    blurb: 'Loosen up for the day.',
    items: [at('arm-circles', 30), at('leg-swings', 20), at('cat-cow', 40), at('down-dog', 30), at('forward-fold', 30), at('side-bend', 20), at('quad', 25)],
  },
  {
    id: 'cool-down',
    name: 'Cool-down',
    blurb: 'Right after a workout.',
    items: [at('forward-fold', 30), at('quad', 30), at('hip-flexor', 30), at('cross-body', 20), at('triceps', 20), at('childs-pose', 40)],
  },
  {
    id: 'hips-legs',
    name: 'Hips & legs',
    blurb: 'Tight hips, hamstrings and calves.',
    items: [at('leg-swings', 20), at('hip-flexor', 40), at('quad', 30), at('seated-fold', 45), at('calf', 30), at('knee-hug', 40), at('childs-pose', 40)],
  },
  {
    id: 'upper-body',
    name: 'Upper body',
    blurb: 'Shoulders, chest and posture.',
    items: [at('arm-circles', 30), at('doorway-chest', 30), at('cross-body', 30), at('triceps', 30), at('cat-cow', 40), at('cobra', 30), at('childs-pose', 40)],
  },
  {
    id: 'desk-break',
    name: 'Desk break',
    blurb: 'Quick reset, no floor needed.',
    items: [at('arm-circles', 20), at('side-bend', 15), at('cross-body', 15), at('forward-fold', 30), at('quad', 20)],
  },
];

/** Seconds between stretches ("Next up") and before the first ("Get ready"). */
export const NEXT_SECS = 5;
export const READY_SECS = 5;

/** Whole routine length, rounded to minutes (at least 1). */
export const routineMinutes = (r: StretchRoutine) =>
  Math.max(1, Math.round((READY_SECS + r.items.reduce((n, s) => n + s.seconds * (s.sides ? 2 : 1), 0) + NEXT_SECS * (r.items.length - 1)) / 60));

/** A finished stretch routine. */
export interface StretchLog {
  id: string;
  date: string;
  routineId: string;
}

/** Everything the stretch player may say (voice clips are recorded for these). */
export const STRETCH_LINES = {
  ready: 'Get into position.',
  next: 'Next up.',
  switch: 'Switch sides.',
  relax: 'Breathe and relax.',
  done: 'All done. Nice stretch!',
};
export const stretchLines = () => [...Object.values(STRETCH_LINES), ...BASE.map((s) => s.name), '3', '2', '1'];
