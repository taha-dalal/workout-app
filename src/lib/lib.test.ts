import { describe, expect, it } from 'vitest';
import { coverage } from './coverage';
import { suggest } from './suggest';
import { e1rm, isPR, records } from './records';
import { BUILTIN_EXERCISES } from '../data/exercises';
import type { WorkoutLog } from '../types';
import { makeBackup, readBackup, restoreBackup } from './backup';
import { newEntry } from './startWorkout';

const log = (date: string, exerciseId: string, sets: [number, number][]): WorkoutLog => ({
  id: date + exerciseId,
  date,
  entries: [{ exerciseId, sets: sets.map(([weight, reps]) => ({ weight, reps })) }],
});

describe('coverage', () => {
  it('counts primary as 1 and secondary as 0.5 per set, inside the date range', () => {
    const logs = [
      log('2026-12-14T10:00:00Z', 'bench-press', [[135, 10], [135, 8], [135, 8]]),
      log('2026-11-01T10:00:00Z', 'bench-press', [[135, 10]]), // too old
    ];
    const c = coverage(logs, BUILTIN_EXERCISES, new Date('2026-12-09'));
    expect(c.chest).toBe(3);
    expect(c.triceps).toBe(1.5);
    expect(c.shoulders).toBe(1.5);
    expect(c.quads).toBe(0);
  });
});

describe('suggest', () => {
  it('returns most-neglected muscles below target, with exercises', () => {
    const logs = [log('2026-12-14T10:00:00Z', 'bench-press', Array(12).fill([135, 10]))];
    const c = coverage(logs, BUILTIN_EXERCISES, new Date('2026-12-09'));
    const s = suggest(c, BUILTIN_EXERCISES, 10);
    expect(s.map((x) => x.muscle)).not.toContain('chest');
    expect(s[0].sets).toBe(0);
    expect(s[0].exercises.length).toBeGreaterThan(0);
  });
});

describe('records', () => {
  const logs = [log('2026-12-01T10:00:00Z', 'squat', [[225, 5], [205, 8]])];
  const r = records(logs, 'squat');

  it('tracks max weight and estimated 1RM', () => {
    expect(r.maxWeight).toBe(225);
    expect(e1rm({ weight: 225, reps: 5 })).toBe(263);
    expect(r.bestE1rm).toBe(263);
  });

  it('detects PRs', () => {
    expect(isPR({ weight: 230, reps: 1 }, r)).toBe(true); // heavier
    expect(isPR({ weight: 205, reps: 9 }, r)).toBe(true); // more reps at same weight
    expect(isPR({ weight: 205, reps: 8 }, r)).toBe(false);
    expect(isPR({ weight: 185, reps: 20 }, r)).toBe(false); // weight never logged
    expect(isPR({ weight: 100, reps: 5 }, records([], 'squat'))).toBe(false); // first ever
  });
});

describe('presets', () => {
  it.each([2, 3, 4, 5, 6])('%i-day plan trains every muscle each week', async (days) => {
    const { buildPreset } = await import('../data/presets');
    const plan = buildPreset(days);
    const ids = new Set(BUILTIN_EXERCISES.map((e) => e.id));
    plan.forEach((d) => d.exerciseIds.forEach((id) => expect(ids.has(id)).toBe(true)));
    const logs: WorkoutLog[] = plan.map((d) => ({
      id: d.id,
      date: '2026-12-14T10:00:00Z',
      entries: d.exerciseIds.map((exerciseId) => ({ exerciseId, sets: [{ weight: 1, reps: 1 }] })),
    }));
    const c = coverage(logs, BUILTIN_EXERCISES, new Date(0));
    for (const [m, v] of Object.entries(c)) expect(v, m).toBeGreaterThan(0);
  });
});

describe('muscleStats', async () => {
  const { lastTrained, recovery, weeklySets, topExercises, ago } = await import('./muscleStats');
  const now = new Date('2026-12-16T12:00:00');
  const logs = [
    log('2026-12-16T08:00:00', 'bench-press', [[100, 10], [100, 10]]), // Wed this week
    log('2026-12-08T08:00:00', 'squat', [[100, 5]]), // last week
    log('2026-12-14T08:00:00', 'db-bench', [[40, 10]]), // Mon this week
  ];

  it('finds last trained time and recovery status', () => {
    const last = lastTrained(logs, BUILTIN_EXERCISES);
    expect(recovery(last.chest, now)).toBe('just');
    expect(recovery(last.triceps, now)).toBe('just'); // secondary counts
    expect(recovery(last.quads, now)).toBe('ready');
    expect(recovery(null, now)).toBe('ready');
    expect(recovery(new Date('2026-12-15T06:00:00'), now)).toBe('recovering');
    expect(ago(last.quads, now)).toBe('8 days ago');
    expect(ago(last.chest, now)).toBe('today');
    expect(ago(null, now)).toBeNull();
  });

  it('splits sets into weeks and ranks exercises', () => {
    expect(weeklySets(logs, BUILTIN_EXERCISES, 'chest', 4, now)).toEqual([0, 0, 0, 3]);
    expect(weeklySets(logs, BUILTIN_EXERCISES, 'quads', 4, now)).toEqual([0, 0, 1, 0]);
    expect(topExercises(logs, BUILTIN_EXERCISES, 'chest').map((x) => x.exercise.id)).toEqual(['bench-press', 'db-bench']);
  });
});

describe('tutorials', async () => {
  const { TUTORIALS } = await import('../data/tutorials');
  const { MOVES, solve, pathSegments } = await import('../data/moves');
  it('every exercise (gym and calisthenics) has a tutorial with a real animation', async () => {
    const { CAL_EXERCISES } = await import('../data/calisthenics');
    const all = [...BUILTIN_EXERCISES, ...CAL_EXERCISES];
    for (const e of all) {
      const how = TUTORIALS[e.id];
      expect(how, e.id).toBeDefined();
      expect(MOVES[how.move], `${e.id} → ${how.move}`).toBeDefined();
      expect(how.steps.length, e.id).toBeGreaterThanOrEqual(3);
    }
    expect(Object.keys(TUTORIALS).filter((id) => !all.some((e) => e.id === id))).toEqual([]);
  });
  it('poses keep bone lengths and parse prop outlines', () => {
    const j = solve(MOVES.squat.poses[1]);
    const d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    expect(d(j.hip, j.kn)).toBeCloseTo(40);
    expect(d(j.kn, j.an)).toBeCloseTo(40);
    expect(j.an.slice(0, 2)).toEqual([100, 183]); // pinned joint stays put
    expect(pathSegments('M0 0 H10 V5 Z')).toEqual([[[0, 0], [10, 0]], [[10, 0], [10, 5]], [[10, 5], [0, 0]]]);
  });
});

describe('calisthenics', async () => {
  const { SKILLS, skillLevel, calExercise, CAL_EXERCISES } = await import('../data/calisthenics');
  const { MOVES, solve } = await import('../data/moves');
  const { TUTORIALS } = await import('../data/tutorials');
  const { TRACKS } = await import('./formCheck');
  const cal = (id: string, sets: number[]) => ({ id: id + sets, date: '2026-12-01', entries: [{ id, sets }] });
  it('every step is a known exercise', () => {
    for (const s of SKILLS) for (const l of s.levels) expect(calExercise(l.id), l.id).toBeDefined();
  });
  it('calisthenics-only steps stay out of the gym list (and the body chart)', () => {
    for (const e of CAL_EXERCISES) expect(BUILTIN_EXERCISES.some((b) => b.id === e.id), e.id).toBe(false);
  });
  it('the camera only tracks calisthenics moves', () => {
    const calMoves = new Set(SKILLS.flatMap((s) => s.levels.map((l) => TUTORIALS[l.id].move)));
    expect(Object.keys(TRACKS).filter((m) => !calMoves.has(m))).toEqual([]);
  });
  it('level = step after the hardest goal beaten', () => {
    const push = SKILLS.find((s) => s.id === 'push')!;
    expect(skillLevel(push, [])).toBe(0);
    expect(skillLevel(push, [cal('wall-push-up', [12])])).toBe(0); // not there yet
    expect(skillLevel(push, [cal('push-up', [15])])).toBe(4); // skips the easier steps
    expect(skillLevel(push, [cal('one-arm-push-up', [5])])).toBe(push.levels.length);
  });
  it('hands and feet land on the floor, wall and bar in every pose', () => {
    const near = (p: number[], x: number, y: number) => expect(Math.hypot(p[0] - x, p[1] - y)).toBeLessThan(3);
    for (const p of MOVES.wallPushUp.poses) near(solve(p).ha, 150, 70);
    for (const p of MOVES.inclinePushUp.poses) near(solve(p).ha, 150, 135);
    for (const p of MOVES.kneePushUp.poses) near(solve(p).ha, 146, 183);
    for (const p of MOVES.invertedRow.poses) near(solve(p).ha, 140, 107);
    for (const p of MOVES.pikePushUp.poses) near(solve(p).an, 38, 183);
  });
});

describe('formCheck', async () => {
  const { angle, countStep, newCounter, TRACKS } = await import('./formCheck');
  const run = (track: { work: number; rest: number }, seq: number[]) => {
    let c = newCounter();
    const events: string[] = [];
    for (const v of seq) {
      const r = countStep(c, track, v);
      c = r.c;
      if (r.event) events.push(r.event);
    }
    return { reps: c.reps, events };
  };
  it('measures joint angles', () => {
    expect(angle({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 })).toBeCloseTo(90);
    expect(angle({ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(180);
  });
  it('counts full reps and flags half reps', () => {
    const push = { work: 95, rest: 150 };
    expect(run(push, [170, 130, 90, 120, 165, 140, 85, 160])).toEqual({ reps: 2, events: ['rep', 'rep'] });
    expect(run(push, [170, 115, 160])).toEqual({ reps: 0, events: ['short'] });
    expect(run(push, [170, 140, 165])).toEqual({ reps: 0, events: [] }); // a wobble isn't a rep
  });
  it('does not count a plank while you are standing', async () => {
    const { formCue } = await import('./formCheck');
    const body = (pts: [number, number][]) => {
      const l = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 1 }));
      [11, 13, 15, 23, 25, 27].forEach((i, k) => (l[i] = { x: pts[k][0], y: pts[k][1], visibility: 1 }));
      return l;
    };
    const plank = (TRACKS.plank as { form: Parameters<typeof formCue>[1] }).form;
    // sh, el, wr, hip, kn, an
    expect(formCue(body([[0.5, 0.2], [0.5, 0.35], [0.5, 0.5], [0.5, 0.5], [0.5, 0.7], [0.5, 0.9]]), plank, 0, 1)).toBe('Get down into position');
    expect(formCue(body([[0.8, 0.6], [0.8, 0.7], [0.8, 0.8], [0.5, 0.62], [0.35, 0.63], [0.2, 0.64]]), plank, 0, 1)).toBeNull();
    expect(formCue(body([[0.8, 0.6], [0.8, 0.7], [0.8, 0.8], [0.5, 0.75], [0.35, 0.7], [0.2, 0.64]]), plank, 0, 1)).toBe('Keep your body straight');
  });
});

describe('animations', async () => {
  const { MOVES, blend, solve } = await import('../data/moves');
  // every frame of every move: nothing under the floor, nothing out of frame, no limb spinning round
  it('stay above the floor, inside the frame, and never jump', () => {
    for (const [key, m] of Object.entries(MOVES)) {
      const n = m.poses.length;
      for (let i = 0; i < n; i++) {
        let prev: ReturnType<typeof solve> | null = null;
        for (let s = 0; s <= 50; s++) {
          const j = solve(blend(m.poses[i], m.poses[(i + 1) % n], s / 50), m.view);
          for (const [k, p] of Object.entries(j)) {
            const r = k === 'head' ? 11 : 0;
            expect(p[1] + r, `${key} ${k} under floor`).toBeLessThanOrEqual(186);
            expect(p[1] - r, `${key} ${k} above frame`).toBeGreaterThanOrEqual(-30);
            expect(p[0], `${key} ${k} off the side`).toBeGreaterThanOrEqual(-10);
            expect(p[0], `${key} ${k} off the side`).toBeLessThanOrEqual(210);
            if (prev) {
              const q = prev[k as keyof typeof j];
              expect(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), `${key} ${k} jumps`).toBeLessThan(8);
            }
          }
          prev = j;
        }
      }
    }
  });
});

describe('backup', () => {
  const mem = (init: Record<string, string> = {}) => {
    const m = new Map(Object.entries(init));
    return {
      get length() { return m.size; },
      key: (i: number) => [...m.keys()][i] ?? null,
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
      clear: () => m.clear(),
      m,
    } as unknown as Storage & { m: Map<string, string> };
  };

  it('round-trips only this app\'s data and replaces what was there', () => {
    const a = mem({ 'workout-app:logs': '[{"id":"x"}]', 'workout-app:settings': '{"unit":"kg"}', other: 'keep' });
    const text = makeBackup(a);
    const b = mem({ 'workout-app:logs': '[]', 'workout-app:active': '{"old":1}', other: 'mine' });
    restoreBackup(readBackup(text), b);
    expect(b.m.get('workout-app:logs')).toBe('[{"id":"x"}]');
    expect(b.m.get('workout-app:settings')).toBe('{"unit":"kg"}');
    expect(b.m.has('workout-app:active')).toBe(false);
    expect(b.m.get('other')).toBe('mine');
  });

  it('reset wipes every app key and nothing else', () => {
    const a = mem({ 'workout-app:logs': '[1]', 'workout-app:routine': '[1]', other: 'keep' });
    restoreBackup({}, a);
    expect([...a.m.keys()]).toEqual(['other']);
  });

  it('rejects files that are not backups', () => {
    expect(() => readBackup('hello')).toThrow(/isn't a workout backup/);
    expect(() => readBackup('{"app":"something-else","data":{}}')).toThrow(/isn't a workout backup/);
    expect(() => readBackup('{"app":"workout-tracker-backup","data":{"logs":5}}')).toThrow(/damaged/);
  });
});

describe('stretches', async () => {
  const { STRETCHES, STRETCH_ROUTINES, routineMinutes } = await import('../data/stretches');
  const { MOVES } = await import('../data/moves');
  it('every stretch has an animation and every routine is a few minutes', () => {
    for (const s of STRETCHES) expect(MOVES[s.move], s.id).toBeDefined();
    for (const r of STRETCH_ROUTINES) {
      expect(r.items.length, r.id).toBeGreaterThan(3);
      expect(routineMinutes(r), r.id).toBeGreaterThanOrEqual(3);
      expect(routineMinutes(r), r.id).toBeLessThanOrEqual(8);
    }
  });
});

describe('achievements', async () => {
  const { earned, newlyEarned } = await import('./achievements');
  const { BUILTIN_EXERCISES } = await import('../data/exercises');
  const day = (n: number) => new Date(2026, 0, 5 + n, 12).toISOString(); // Mon 5 Jan 2026 + n days
  const gym = (n: number, weight = 100, reps = 5) => ({ id: `g${n}`, date: day(n), entries: [{ exerciseId: 'bench-press', sets: [{ weight, reps }] }] });
  const base = { logs: [], calLogs: [], stretchLogs: [], bodyweight: [], exercises: BUILTIN_EXERCISES };

  it('starts with nothing', () => expect(earned(base).size).toBe(0));

  it('counts a 4-week streak only when the weeks are back to back', () => {
    expect(earned({ ...base, logs: [gym(0), gym(7), gym(14), gym(21)] }).has('streak-4')).toBe(true);
    expect(earned({ ...base, logs: [gym(0), gym(7), gym(21), gym(28)] }).has('streak-4')).toBe(false);
  });

  it('a heavier set is a record, the same set again is not', () => {
    expect(earned({ ...base, logs: [gym(0), gym(2, 105)] }).has('first-pr')).toBe(true);
    expect(earned({ ...base, logs: [gym(0), gym(2)] }).has('first-pr')).toBe(false);
  });

  it('adds up calisthenics reps but not hold seconds, and finds a 90+ form score', () => {
    const cal = (sets: number[], id = 'push-up', scores?: number[]) => ({ id: 'c', date: day(0), entries: [{ id, sets, ...(scores ? { scores } : {}) }] });
    const d = { ...base, calLogs: [cal([50, 50]), cal([600], 'plank')] };
    expect(earned(d).has('cal-reps-100')).toBe(true);
    expect(earned({ ...base, calLogs: [cal([50, 49]), cal([600], 'plank')] }).has('cal-reps-100')).toBe(false);
    expect(earned({ ...base, calLogs: [cal([10], 'push-up', [88, 91])] }).has('form-90')).toBe(true);
  });

  it('reports only what the new workout unlocked', () => {
    const before = { ...base, logs: [gym(0)] };
    const after = { ...before, logs: [gym(0), gym(2, 110)], bodyweight: [{ date: day(2), weight: 180 }] };
    expect(newlyEarned(before, after).map((a) => a.id).sort()).toEqual(['first-pr', 'first-weigh-in']);
  });
});

describe('newEntry weight bump', () => {
  const at = (sets: [number, number][]) => [log('2026-12-14T10:00:00Z', 'bench-press', sets)];
  it('adds one step only when every set hit the target reps', () => {
    const up = newEntry('bench-press', at([[135, 10], [135, 10], [135, 11]]), 3, 10, 5);
    expect(up.bump).toBe(5);
    expect(up.sets.map((s) => s.weight)).toEqual([140, 140, 140]);
    const same = newEntry('bench-press', at([[135, 10], [135, 9], [135, 8]]), 3, 10, 5);
    expect(same.bump).toBeUndefined();
    expect(same.sets[0].weight).toBe(135);
  });
  it('never bumps body weight or a first time', () => {
    expect(newEntry('bench-press', at([[0, 12], [0, 12], [0, 12]]), 3, 10, 5).bump).toBeUndefined();
    expect(newEntry('bench-press', [], 3, 10, 5).bump).toBeUndefined();
  });
});

describe('spinning body', () => {
  it('knows which side faces the viewer', async () => {
    const { facing } = await import('./facing');
    expect(facing(0)).toBe('front');
    expect(facing(Math.PI)).toBe('back');
    expect(facing(-Math.PI * 2 + 0.3)).toBe('front');
    expect(facing(Math.PI * 3 - 0.2)).toBe('back');
  });
});
