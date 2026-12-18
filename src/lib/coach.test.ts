import { describe, expect, it } from 'vitest';
import { HOLD_MS, MOVE_MS, poseAt } from '../components/MoveDemo';
import { MOVES, solve, type Joint } from '../data/moves';
import { TRACKS, triAngle, type Lm } from './formCheck';
import { linesFor, newCoach, PHRASES, step, type Coach } from './coach';
import CLIPS from '../data/voiceClips.json';
import { slug } from './voice';
import { stretchLines } from '../data/stretches';

// The animation's joints as MediaPipe landmarks: near side = body's left (odd indices).
const MAP: [Joint, number][] = [
  ['head', 0], ['sh', 11], ['sh', 12], ['el', 13], ['el2', 14], ['ha', 15], ['ha2', 16],
  ['hip', 23], ['hip', 24], ['kn', 25], ['kn2', 26], ['an', 27], ['an2', 28], ['to', 31], ['to2', 32],
];
const ASPECT = 220 / 222; // the demo's viewBox
function landmarks(move: string, ms: number): Lm[] {
  const m = MOVES[move];
  const j = solve(poseAt(m, ms), m.view);
  const out: Lm[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.05 }));
  for (const [name, i] of MAP) out[i] = { x: (j[name][0] + 10) / 220, y: (j[name][1] + 30) / 222, visibility: i % 2 ? 0.95 : 0.85 };
  return out;
}
const FPS = 30;
/** Run the coach over `ms` of a move's animation starting at animation time `from`. */
function run(c: Coach, move: string, from: number, ms: number, t0: number, freeze = false) {
  const said: string[] = [];
  let t = t0;
  for (let k = 0; k * (1000 / FPS) < ms; k++) {
    t = t0 + k * (1000 / FPS);
    const r = step(c, landmarks(move, freeze ? from : from + (t - t0)), t, ASPECT);
    c = r.c;
    said.push(...r.say);
  }
  return { c, said, t };
}
const cycle = (move: string) => MOVES[move].poses.length * (MOVE_MS + HOLD_MS);

describe('camera coach, driven by each exercise animation', () => {
  for (const [move, track] of Object.entries(TRACKS)) {
    it(`${move}: finds you, counts you in, then ${track.kind === 'hold' ? 'times the hold' : 'counts every rep'}`, () => {
      // stand still in the start position: find -> 3, 2, 1, go
      let r = run(newCoach(track, 10), move, 0, 4500, 1000, true);
      expect(r.c.view.phase).toBe('go');
      expect(r.said.slice(0, 4)).toEqual(['3', '2', '1', PHRASES.go]);
      if (track.kind === 'hold') {
        r = run(r.c, move, 0, 8000, r.t + 33, true);
        expect(r.c.view.count).toBeGreaterThanOrEqual(7);
        expect(r.c.view.cue).toBeNull(); // the demo's form is good
        expect(r.c.view.score).toBeGreaterThanOrEqual(90);
      } else {
        r = run(r.c, move, 0, cycle(move) * 3, r.t + 33);
        expect(r.c.view.count).toBe(3);
        expect(r.c.view.attempts).toEqual(['full', 'full', 'full']);
        expect(r.said).toEqual(expect.arrayContaining(['1', '2', '3']));
        expect(r.c.view.score, `clean demo reps score well (good ${r.c.goodMs} bad ${r.c.badMs} fast ${r.c.fast})`).toBeGreaterThanOrEqual(90);
      }
    });
  }
});

describe('camera coach flow', () => {
  const track = TRACKS.pushUp;
  it('pauses when you leave the frame and resumes without a new countdown', () => {
    let r = run(newCoach(track, 10), 'pushUp', 0, 4500, 1000, true);
    let c = r.c;
    let t = r.t;
    for (let k = 1; k <= 60; k++) c = step(c, undefined, (t += 33), ASPECT).c; // 2 s gone
    expect(c.view.phase).toBe('paused');
    expect(c.view.cue).toBe(PHRASES.back);
    r = run(c, 'pushUp', 0, cycle('pushUp'), t + 33);
    expect(r.c.view.phase).toBe('go');
    expect(r.c.view.count).toBe(1);
  });

  it('says "three more" and "last one" on the way to the goal, then celebrates', () => {
    const r = run(run(newCoach(track, 4), 'pushUp', 0, 4500, 1000, true).c, 'pushUp', 0, cycle('pushUp') * 4, 6000);
    expect(r.said).toEqual(expect.arrayContaining([PHRASES.threeMore, PHRASES.lastOne, PHRASES.goal]));
    expect(r.c.view.goalHit).toBe(true);
  });

  it('flags a rep that only goes halfway down', () => {
    let c = run(newCoach(track, 10), 'pushUp', 0, 4500, 1000, true).c;
    let t = 6000;
    // go down only until the elbow is at ~115 degrees (deep enough to be an attempt, not a rep), then back up
    const elbow = (ms: number) => triAngle(landmarks('pushUp', ms), ['sh', 'el', 'wr'], 0, ASPECT);
    let turn = HOLD_MS;
    while (elbow(turn) > 115) turn += 10;
    const frames = [...Array.from({ length: 30 }, (_, k) => (turn * k) / 29), ...Array.from({ length: 30 }, (_, k) => turn * (1 - k / 29)), 0, 0, 0, 0];
    for (const ms of frames) c = step(c, landmarks('pushUp', ms), (t += 33), ASPECT).c;
    expect(c.view.count).toBe(0);
    expect(c.view.attempts).toEqual(['short']);
    expect(c.view.cue).toBe(track.kind === 'reps' ? track.short : '');
    // only attempt was too shallow: depth drags the score down and is the tip
    expect(c.view.score).toBeLessThan(70);
    expect(c.view.scoreTip).toBe(track.kind === 'reps' ? track.short : '');
  });

  it('every line the coach can say has a recorded voice clip', () => {
    const have = new Set(CLIPS);
    const missing = Object.values(TRACKS).flatMap((t) => linesFor(t, 60)).filter((l) => !have.has(slug(l)));
    expect(missing).toEqual([]);
  });

  it('every line the stretch coach can say has a recorded voice clip', () => {
    const have = new Set(CLIPS);
    expect(stretchLines().filter((l) => !have.has(slug(l)))).toEqual([]);
  });
});
