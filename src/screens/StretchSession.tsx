import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Pause, Play, SkipForward, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import MoveDemo from '../components/MoveDemo';
import HeroIcon from '../components/HeroIcon';
import { useStore } from '../store';
import { uid, useStored } from '../storage';
import { useBackClose, useWakeLock } from '../lib/mobile';
import { UnlockCards, useAchData } from '../components/Achievements';
import { newlyEarned } from '../lib/achievements';

import { hush, preload, speak, type VoiceId } from '../lib/voice';
import { NEXT_SECS, READY_SECS, routineMinutes, STRETCH_LINES, STRETCH_ROUTINES, stretchLines, type RoutineItem } from '../data/stretches';

type Seg = { kind: 'ready' | 'next' | 'hold'; item: number; secs: number };

/** Timeline: get ready, hold, next up, hold, ... */
export function segments(items: RoutineItem[]): Seg[] {
  return items.flatMap((s, i): Seg[] => [
    { kind: i === 0 ? 'ready' : 'next', item: i, secs: i === 0 ? READY_SECS : NEXT_SECS },
    { kind: 'hold', item: i, secs: s.seconds * (s.sides ? 2 : 1) },
  ]);
}

/** Guided stretch routine: animation, countdown ring and the coach voice. */
export default function StretchSession({ routineId, onDone }: { routineId: string; onDone: () => void }) {
  const { setStretchLogs } = useStore();
  const ach = useAchData();
  const achBefore = useRef(ach); // badges as they were when the routine started
  useWakeLock();
  useBackClose(onDone);
  const routine = STRETCH_ROUTINES.find((r) => r.id === routineId) ?? STRETCH_ROUTINES[0];
  const segs = useMemo(() => segments(routine.items), [routine]);
  const [si, setSi] = useState(0);
  const [ms, setMs] = useState(0);
  const [paused, setPaused] = useState(false);
  const [sound, setSound] = useStored('coachSound', true);
  const [voice] = useStored<VoiceId>('coachVoice', 'af_heart');
  const say = useRef<(l: string[]) => void>(() => {});
  say.current = (lines) => sound && speak(lines, voice);
  const finished = si >= segs.length;
  const seg = segs[Math.min(si, segs.length - 1)];
  const item = routine.items[seg.item];

  useEffect(() => preload(voice, stretchLines()), [voice]);
  useEffect(() => void (sound || hush()), [sound]);
  useEffect(() => () => hush(), []);

  // clock: only runs while not paused; dev builds can speed it up for screenshots
  useEffect(() => {
    if (paused || finished) return;
    const speed = import.meta.env.DEV ? ((window as { __stretchSpeed?: number }).__stretchSpeed ?? 1) : 1;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      setMs((m) => m + (now - last) * speed);
      last = now;
    }, 100);
    return () => clearInterval(t);
  }, [paused, finished]);

  // move on when the segment's time is up
  useEffect(() => {
    if (!finished && ms >= seg.secs * 1000) {
      setSi((i) => i + 1);
      setMs(0);
    }
  }, [ms, seg, finished]);

  // what to say: on entering a segment, halfway, and the last 3 seconds of a hold
  const spoken = useRef(new Set<string>());
  useEffect(() => {
    if (finished) return;
    const sec = Math.floor(ms / 1000);
    const once = (key: string, lines: string[]) => {
      const k = `${si}:${key}`;
      if (spoken.current.has(k)) return;
      spoken.current.add(k);
      say.current(lines);
    };
    if (seg.kind !== 'hold') return once('in', [seg.kind === 'ready' ? STRETCH_LINES.ready : STRETCH_LINES.next, item.name]);
    const left = seg.secs - sec;
    if (sec === Math.floor(seg.secs / 2) && sec > 0) once('half', [item.sides ? STRETCH_LINES.switch : STRETCH_LINES.relax]);
    if (left <= 3 && left >= 1) once(`c${left}`, [String(left)]);
  }, [ms, si, seg, item, finished]);

  // finished: save once and say well done
  useEffect(() => {
    if (!finished) return;
    setStretchLogs((l) => [...l, { id: uid(), date: new Date().toISOString(), routineId: routine.id }]);
    say.current([STRETCH_LINES.done]);
  }, [finished, routine.id, setStretchLogs]);

  if (finished)
    return (
      <div className="screen focus complete">
        <div className="hero">
          <HeroIcon icon={Sparkles} tone="green" className="pop" />
          <h1>Nice stretch!</h1>
          <p className="muted">{routine.name} · {routineMinutes(routine)} min · {routine.items.length} stretches</p>
        </div>
        <UnlockCards list={newlyEarned(achBefore.current, ach)} />
        <button className="go-button" onClick={onDone}><Check size={26} strokeWidth={3} aria-hidden="true" /> DONE</button>
      </div>
    );

  const left = Math.max(0, Math.ceil(seg.secs - ms / 1000));
  const half = seg.kind === 'hold' && item.sides ? (ms / 1000 < seg.secs / 2 ? 'Side 1' : 'Side 2') : null;
  const holdsDone = segs.slice(0, si).filter((s) => s.kind === 'hold').length;
  const r = 88;
  const circ = 2 * Math.PI * r;
  const frac = Math.max(0, 1 - ms / 1000 / seg.secs);
  const skip = () => {
    setSi((i) => i + 1);
    setMs(0);
  };

  return (
    <div className="screen stretch-session">
      <div className="top-bar">
        <button className="icon-button" onClick={onDone} aria-label="Stop stretching"><X size={22} /></button>
        <div className="progress"><div style={{ transform: `scaleX(${holdsDone / routine.items.length})` }} /></div>
        <button className="icon-button" onClick={() => setSound((s) => !s)} aria-label={sound ? 'Mute voice' : 'Turn voice on'}>
          {sound ? <Volume2 size={22} /> : <VolumeX size={22} />}
        </button>
      </div>

      <div className="stretch-head">
        <p className="eyebrow">
          {seg.kind === 'ready' ? 'Get ready' : seg.kind === 'next' ? 'Next up' : `${seg.item + 1} of ${routine.items.length}`}
          {half && ` · ${half}`}
        </p>
        <h1 className="exercise-name">{item.name}</h1>
        <p className="muted">{item.cue}</p>
      </div>

      <div className="stretch-demo">
        <MoveDemo key={item.id} move={item.move} equip="body" label={item.name} bare />
      </div>

      <div className="stretch-bottom">
        <div className={'ring small' + (seg.kind !== 'hold' ? ' waiting' : left <= 3 ? ' ending' : '')}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx={100} cy={100} r={r} style={{ stroke: 'var(--tint)' }} strokeWidth={14} fill="none" />
            <circle cx={100} cy={100} r={r} className="ring-progress" stroke="var(--accent)" strokeWidth={14} fill="none" strokeLinecap="round"
              strokeDasharray={circ} strokeDashoffset={circ * (1 - frac)} transform="rotate(-90 100 100)" />
          </svg>
          <span className="ring-time" aria-live="off">{left}</span>
        </div>
        <div className="stretch-controls">
          <button className="big-secondary" onClick={() => setPaused((p) => !p)}>
            {paused ? <><Play size={20} fill="currentColor" aria-hidden="true" /> Resume</> : <><Pause size={20} aria-hidden="true" /> Pause</>}
          </button>
          <button className="big-secondary" onClick={skip}>
            Skip <SkipForward size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
