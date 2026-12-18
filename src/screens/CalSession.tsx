import { useCallback, useEffect, useState } from 'react';
import { Camera, Check, CirclePlay, PartyPopper, Timer, Trophy, Unlock, X } from 'lucide-react';
import { useStore } from '../store';
import { uid } from '../storage';
import { bestSet, calExercise, skillLevel, skillOf, SKILLS, type CalLog, type CalSession } from '../data/calisthenics';
import { TUTORIALS } from '../data/tutorials';
import { TRACKS } from '../lib/formCheck';
import Stepper from '../components/Stepper';
import RestOverlay from '../components/RestOverlay';
import TutorialSheet from '../components/TutorialSheet';
import CameraCoach from '../components/CameraCoach';
import HeroIcon from '../components/HeroIcon';
import Sheet from '../components/Sheet';
import { useWakeLock } from '../lib/mobile';
import { UnlockCards, useAchData } from '../components/Achievements';
import { newlyEarned } from '../lib/achievements';


const name = (id: string) => calExercise(id)?.name ?? id;
const unitOf = (id: string) => (calExercise(id)?.hold ? 'sec' : 'reps');

/** A calisthenics session: one set at a time, reps only (or a timer for holds). */
export default function CalSessionScreen({ onDone }: { onDone: () => void }) {
  const { calActive: s, setCalActive, calLogs, setCalLogs, settings } = useStore();
  const ach = useAchData();
  useWakeLock();
  const [rest, setRest] = useState<{ next: string; pr: boolean } | null>(null);
  const [sheet, setSheet] = useState<null | 'how' | 'camera' | 'quit'>(null);
  const closeRest = useCallback(() => setRest(null), []);
  if (!s) return null;
  const update = (f: (x: CalSession) => CalSession) => setCalActive((x) => (x ? f(x) : x));

  const ei = s.entries.findIndex((e) => e.sets.some((x) => !x.done));
  const entry = ei >= 0 ? s.entries[ei] : null;
  const si = entry ? entry.sets.findIndex((x) => !x.done) : -1;
  const total = s.entries.reduce((n, e) => n + e.sets.length, 0);
  const done = s.entries.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);

  const toLog = (): CalLog => ({
    id: uid(),
    date: new Date().toISOString(),
    entries: s.entries
      .map((e) => {
        const done = e.sets.filter((x) => x.done && x.reps > 0);
        const scores = done.flatMap((x) => (x.score === undefined ? [] : [x.score]));
        return { id: e.id, sets: done.map((x) => x.reps), ...(scores.length ? { scores } : {}) };
      })
      .filter((e) => e.sets.length),
  });
  const save = () => {
    const log = toLog();
    if (log.entries.length) setCalLogs((l) => [...l, log]);
    setCalActive(null);
    onDone();
  };
  const discard = () => {
    setCalActive(null);
    onDone();
  };

  // ---------- Finished ----------
  if (!entry) {
    const after = [...calLogs, toLog()];
    const unlocked = SKILLS.filter((sk) => skillLevel(sk, after) > skillLevel(sk, calLogs));
    const reps = s.entries.reduce((n, e) => n + e.sets.reduce((m, x) => m + (unitOf(e.id) === 'reps' ? x.reps : 0), 0), 0);
    const minutes = Math.max(1, Math.round((Date.now() - new Date(s.startedAt).getTime()) / 60000));
    return (
      <div className="screen focus complete">
        <div className="hero">
          <HeroIcon icon={PartyPopper} tone="green" className="pop" />
          <h1>Session complete!</h1>
          <p className="muted">{s.title}</p>
        </div>
        <div className="stats">
          <div className="stat"><span className="muted small">Time</span><strong>{minutes} min</strong></div>
          <div className="stat"><span className="muted small">Sets</span><strong>{done}</strong></div>
          <div className="stat"><span className="muted small">Reps</span><strong>{reps}</strong></div>
        </div>
        <UnlockCards list={newlyEarned(ach, { ...ach, calLogs: after })} />
        {unlocked.map((sk) => {
          const lvl = skillLevel(sk, after);
          return (
            <div key={sk.id} className="card unlock-card pop">
              <HeroIcon icon={lvl >= sk.levels.length ? Trophy : Unlock} tone="green" />
              <div>
                <p className="eyebrow">{sk.name} · {lvl >= sk.levels.length ? 'mastered' : 'new step unlocked'}</p>
                <h2>{lvl >= sk.levels.length ? 'You beat every step!' : name(sk.levels[lvl].id)}</h2>
              </div>
            </div>
          );
        })}
        <div className="card">
          <h2>Your sets</h2>
          <ul className="plain">
            {s.entries.map((e) => {
              const best = Math.max(0, ...e.sets.filter((x) => x.done).map((x) => x.reps));
              const scores = e.sets.flatMap((x) => (x.done && x.score !== undefined ? [x.score] : []));
              const form = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
              return (
                <li key={e.id} className="row space">
                  <span>{name(e.id)}</span>
                  <span className={best >= e.goal ? 'goal-hit' : 'muted'}>
                    {e.sets.filter((x) => x.done).map((x) => x.reps).join(' · ') || 'skipped'} {unitOf(e.id)}
                    {form !== null && <span className={'form-score ' + (form >= 80 ? 'good' : 'low')}> · Form <strong>{form}</strong></span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <button className="go-button" onClick={save}><Check size={26} strokeWidth={3} aria-hidden="true" /> SAVE</button>
      </div>
    );
  }

  // ---------- Current set ----------
  const set = entry.sets[si];
  const hold = unitOf(entry.id) === 'sec';
  const where = skillOf(entry.id);
  const pastBest = bestSet(calLogs, entry.id);
  // include sets already done this session, so the same record isn't announced twice
  const best = Math.max(pastBest, ...s.entries.filter((e) => e.id === entry.id).flatMap((e) => e.sets.filter((x) => x.done).map((x) => x.reps)));
  const track = TRACKS[TUTORIALS[entry.id]?.move ?? ''];
  // a typed or camera-counted number carries forward to the next sets; the form score belongs to this set only
  const setReps = (v: number, score?: number | null) =>
    update((x) => ({
      ...x,
      entries: x.entries.map((e, i) =>
        i !== ei ? e : { ...e, sets: e.sets.map((y, j) => (j === si && score != null ? { ...y, reps: v, score } : j >= si && !y.done ? { ...y, reps: v } : y)) },
      ),
    }));
  const finishSet = () => {
    const pr = pastBest > 0 && set.reps > best;
    update((x) => ({
      ...x,
      entries: x.entries.map((e, i) => (i !== ei ? e : { ...e, sets: e.sets.map((y, j) => (j === si ? { ...y, done: true } : y)) })),
    }));
    const lastSet = ei === s.entries.length - 1 && si === entry.sets.length - 1;
    if (lastSet) return;
    const ne = si < entry.sets.length - 1 ? entry : s.entries[ei + 1];
    const nsi = ne === entry ? si + 1 : 0;
    setRest({ pr, next: `${name(ne.id)} · set ${nsi + 1} of ${ne.sets.length} · ${ne.sets[nsi].reps} ${unitOf(ne.id)}` });
  };

  return (
    <div className="screen focus cal-session">
      <div className="top-bar">
        <button className="icon-button" onClick={() => setSheet('quit')} aria-label="Stop session"><X size={22} /></button>
        <div className="progress"><div style={{ transform: `scaleX(${done / total})` }} /></div>
      </div>

      <div className="exercise-head">
        {where && (
          <p className="eyebrow">
            {where.skill.name} · step {where.step + 1} of {where.skill.levels.length}
          </p>
        )}
        <h1 className="exercise-name">{name(entry.id)}</h1>
        <div className="goal-pill">
          <span>Goal <strong>{entry.goal} {unitOf(entry.id)}</strong></span>
          <span className="muted">Best <strong>{best}</strong></span>
        </div>
        <div className="row center-row">
          <button className="how-button" onClick={() => setSheet('how')}><CirclePlay size={20} aria-hidden="true" /> How to</button>
          {track && (
            <button className="how-button" onClick={() => setSheet('camera')}><Camera size={20} aria-hidden="true" /> Camera coach</button>
          )}
        </div>
      </div>

      <div className="set-dots">
        {entry.sets.map((x, j) => (
          <span key={j} className={'set-dot' + (x.done ? ' done' : j === si ? ' current' : '')}>
            {x.done ? <Check size={20} strokeWidth={3} aria-label={`Set ${j + 1} done`} /> : j + 1}
          </span>
        ))}
      </div>
      <p className="center set-label">Set {si + 1} of {entry.sets.length}</p>

      <Stepper label={hold ? 'Seconds' : 'Reps'} value={set.reps} step={1} onChange={setReps} />
      {hold && <HoldTimer key={`${ei}-${si}`} onStop={setReps} />}

      <button className="done-button" onClick={finishSet}><Check size={34} strokeWidth={3.5} aria-hidden="true" /> DONE</button>

      {rest && <RestOverlay seconds={settings.restSeconds} next={rest.next} pr={rest.pr} onClose={closeRest} />}
      {sheet === 'how' && <TutorialSheet exerciseId={entry.id} onClose={() => setSheet(null)} />}
      {sheet === 'camera' && track && (
        <CameraCoach
          track={track}
          name={name(entry.id)}
          goal={entry.goal}
          onClose={() => setSheet(null)}
          onUse={(n, score) => {
            setReps(n, score);
            setSheet(null);
          }}
        />
      )}
      {sheet === 'quit' && (
        <Sheet label="Stop this session?" onClose={() => setSheet(null)}>
          {(close) => (
            <>
              <h2 className="center">Stop this session?</h2>
              <button className="big-primary full" onClick={close}>Keep going</button>
              {done > 0 && <button className="full" onClick={save}>Finish & save what I did</button>}
              <button className="danger ghost full" onClick={discard}>Throw it away</button>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}

/** Stopwatch for holds: start, hold, tap to stop and the seconds fill in. */
function HoldTimer({ onStop }: { onStop: (s: number) => void }) {
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (start === null) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [start]);
  if (start === null)
    return (
      <button className="hold-timer" onClick={() => { setStart(Date.now()); setNow(Date.now()); }}>
        <Timer size={22} aria-hidden="true" /> Start timer
      </button>
    );
  const secs = Math.floor((now - start) / 1000);
  return (
    <button className="hold-timer running" onClick={() => { onStop(secs); setStart(null); }} aria-live="off">
      <strong>{secs}s</strong> Tap to stop
    </button>
  );
}
