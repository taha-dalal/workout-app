import type { MuscleGroup } from '../types';

/**
 * Body figure drawn in a 200×400 box. Every path is the LEFT half of the body
 * (x ≤ 100); the renderer mirrors it to draw the right half.
 */

export const HEAD = { cx: 100, cy: 34, rx: 19, ry: 24 };

export const SILHOUETTE =
  'M100,56 L91,58 L90,72 Q76,76 60,80 Q44,84 41,100 L36,150 Q31,190 28,228 ' +
  'Q25,250 30,262 Q36,268 40,260 Q42,248 42,232 Q48,200 52,172 L58,128 Q60,112 63,110 ' +
  'Q62,140 70,175 Q70,195 64,215 Q60,250 66,290 Q70,305 70,312 Q64,335 72,365 L76,378 ' +
  'L72,392 Q84,398 94,392 L93,378 Q96,350 92,318 Q94,302 94,302 Q98,270 97,240 Q99,228 100,226 Z';

export interface MusclePath {
  muscle: MuscleGroup;
  d: string;
}

const FOREARM = 'M38,168 Q32,196 30,226 Q34,232 40,228 Q48,200 52,174 Q46,164 38,168 Z';

export const FRONT: MusclePath[] = [
  { muscle: 'shoulders', d: 'M62,80 Q46,82 42,98 Q40,112 44,124 Q52,110 62,100 Q68,90 62,80 Z' },
  { muscle: 'chest', d: 'M98,84 Q80,80 66,86 Q62,96 64,110 Q68,126 82,130 Q94,132 98,126 Z' },
  { muscle: 'biceps', d: 'M44,126 Q40,142 42,158 Q48,166 54,160 Q60,142 60,118 Q52,114 44,126 Z' },
  { muscle: 'forearms', d: FOREARM },
  // abs: three rows of blocks + lower abs
  { muscle: 'core', d: 'M88,135 Q88,133 90,133 L98,133 L98,150 L88,150 Z' },
  { muscle: 'core', d: 'M88,153 L98,153 L98,169 L88,169 Z' },
  { muscle: 'core', d: 'M88,172 L98,172 L98,188 L88,188 Z' },
  { muscle: 'core', d: 'M88,191 L98,191 L98,214 Q92,212 88,204 Z' },
  // obliques
  { muscle: 'core', d: 'M68,134 Q64,158 70,186 Q76,198 85,200 L85,136 Q76,130 68,134 Z' },
  // quads: outer + inner (teardrop)
  { muscle: 'quads', d: 'M66,222 Q60,256 68,290 Q74,298 82,294 Q86,262 84,230 Q76,218 66,222 Z' },
  { muscle: 'quads', d: 'M88,248 Q96,268 94,294 Q88,302 84,296 Q88,276 88,248 Z' },
  { muscle: 'calves', d: 'M72,316 Q66,338 74,362 Q78,366 82,360 Q84,336 80,314 Q76,308 72,316 Z' },
  { muscle: 'calves', d: 'M86,318 Q94,336 90,358 Q86,362 85,354 Q88,336 86,318 Z' },
];

export const BACK: MusclePath[] = [
  // traps
  { muscle: 'back', d: 'M100,60 L92,62 Q86,74 66,82 Q82,92 92,112 L100,130 Z' },
  { muscle: 'shoulders', d: 'M62,82 Q46,82 42,98 Q40,112 44,122 Q54,106 66,94 Q68,86 62,82 Z' },
  // lats
  { muscle: 'back', d: 'M68,98 Q62,118 66,148 Q72,176 88,192 L93,170 Q90,140 88,114 Q80,98 68,98 Z' },
  // lower back
  { muscle: 'back', d: 'M94,134 L99,134 L99,206 Q92,204 90,196 Q97,170 94,134 Z' },
  { muscle: 'triceps', d: 'M44,122 Q38,140 42,160 Q50,166 56,158 Q60,140 60,118 Q52,112 44,122 Z' },
  { muscle: 'forearms', d: FOREARM },
  { muscle: 'glutes', d: 'M70,206 Q62,226 68,246 Q82,256 98,250 L98,212 Q84,200 70,206 Z' },
  { muscle: 'hamstrings', d: 'M66,254 Q62,276 70,298 Q76,302 82,296 Q84,274 82,256 Q74,250 66,254 Z' },
  { muscle: 'hamstrings', d: 'M85,256 Q95,264 94,294 Q90,302 86,298 Q87,276 85,256 Z' },
  { muscle: 'calves', d: 'M72,312 Q64,334 74,358 Q80,362 85,354 Q86,330 84,312 Q78,304 72,312 Z' },
  { muscle: 'calves', d: 'M86,312 Q96,330 92,354 Q88,360 86,354 Q88,332 86,312 Z' },
];
