import Sheet from "../components/Sheet";
import { useCallback, useState } from 'react';
import { Check, CheckCircle2, Circle, CirclePlay, Dumbbell, List, PartyPopper, PlayCircle, SkipForward, Flower2, Trophy, X } from 'lucide-react';
import HeroIcon from '../components/HeroIcon';
import { cap, exerciseName, useStore, type ActiveWorkout } from '../store';
import { isPR, lastTime, records } from '../lib/records';
import { coverage } from '../lib/coverage';
import { newEntry, weightStep } from '../lib/startWorkout';
import SetEditSheet from '../components/SetEditSheet';
import { uid } from '../storage';
import type { WorkoutLog } from '../types';
import RestOverlay from '../components/RestOverlay';
import ExercisePicker from '../components/ExercisePicker';
import TutorialSheet from '../components/TutorialSheet';
import Stepper from '../components/Stepper';
import { useWakeLock } from '../lib/mobile';
import BodyMap from '../components/BodyMap';
import { UnlockCards, useAchData } from '../components/Achievements';
import { newlyEarned } from '../lib/achievements';


/** The workout, one set at a time. */
export default function WorkoutLogger({ onDone }: { onDone: () => void }) {
  const { active, setActive, logs, setLogs, exercises, settings, startStretch } = useStore();
  const ach = useAchData();
  useWakeLock();
  const [rest, setRest] = useState<{ next: string; pr: boolean; ei: number; si: number } | null>(null);
  const [fix, setFix] = useState<number | null>(null); // index of a finished set being corrected
  const [prs, setPrs] = useState<string[]>([]);
  const [sheet, setSheet] = useState<null | 'list' | 'pick' | 'quit' | 'how'>(null);

  const closeRest = useCallback(() => setRest(null), []);

  if (!active) return null;
  const update = (f: (w: ActiveWorkout) => ActiveWorkout) => setActive((w) => (w ? f(w) : w));

  // where are we?
  const pending = (i: number) => !active.entries[i].skipped && active.entries[i].sets.some((s) => !s.done);
  const ei = active.entries.findIndex((_, i) => pending(i));
  const entry = ei >= 0 ? active.entries[ei] : null;
  const si = entry ? entry.sets.findIndex((s) => !s.done) : -1;
  const set = entry ? entry.sets[si] : null;

  const totalSets = active.entries.reduce((n, e) => n + (e.skipped ? e.sets.filter((s) => s.done).length : e.sets.length), 0);
  const doneSets = active.entries.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  const remainingExercises = active.entries.filter((_, i) => pending(i)).length;

  const unit = settings.unit;
  const step = weightStep(unit);
  const ex = (id: string) => exercises.find((e) => e.id === id);

  /** Change this set and carry the value forward to the sets after it. */
  const changeSet = (field: 'weight' | 'reps', v: number) =>
    update((w) => ({
      ...w,
      entries: w.entries.map((e, i) =>
        i !== ei ? e : { ...e, sets: e.sets.map((s, j) => (j >= si && !s.done ? { ...s, [field]: v } : s)) },
      ),
    }));

  const finishSet = () => {
    if (!entry || !set) return;
    // compare with past workouts AND sets already done today, so a record is only announced once;
    // the first time ever doing a lift isn't a record
    const today = { id: '', date: '', entries: [{ exerciseId: entry.exerciseId, sets: entry.sets.filter((s) => s.done) }] };
    const pr = records(logs, entry.exerciseId).repsAtWeight.size > 0 && isPR(set, records([...logs, today], entry.exerciseId));
    const after: ActiveWorkout = {
      ...active,
      entries: active.entries.map((e, i) =>
        i !== ei ? e : { ...e, sets: e.sets.map((s, j) => (j === si ? { ...s, done: true } : s)) },
      ),
    };
    setActive(after);
    if (pr) setPrs((p) => [...p, `${exerciseName(exercises, entry.exerciseId)}: ${set.weight} ${unit} × ${set.reps}`]);

    // what's next?
    const nei = after.entries.findIndex((e) => !e.skipped && e.sets.some((s) => !s.done));
    if (nei < 0) return; // workout complete
    const ne = after.entries[nei];
    const nsi = ne.sets.findIndex((s) => !s.done);
    const ns = ne.sets[nsi];
    setRest({
      pr,
      ei,
      si,
      next: `${exerciseName(exercises, ne.exerciseId)} · set ${nsi + 1} of ${ne.sets.length} · ${ns.weight ? `${ns.weight} ${unit}` : 'body weight'} × ${ns.reps}`,
    });
  };

  /** Take back the set just finished (DONE tapped by mistake). */
  const undoSet = () => {
    if (!rest) return;
    const { ei: e, si: j, pr } = rest;
    update((w) => ({
      ...w,
      entries: w.entries.map((x, i) => (i !== e ? x : { ...x, sets: x.sets.map((s, k) => (k === j ? { ...s, done: false } : s)) })),
    }));
    if (pr) setPrs((p) => p.slice(0, -1));
    setRest(null);
  };

  const save = (coolDown = false) => {
    const entries = active.entries
      .map((e) => ({
        exerciseId: e.exerciseId,
        sets: e.sets.filter((s) => s.done && s.reps > 0).map(({ weight, reps }) => ({ weight, reps })),
      }))
      .filter((e) => e.sets.length > 0);
    if (entries.length) {
      setLogs((l) => [...l, { id: uid(), date: new Date().toISOString(), routineDayId: active.routineDayId, entries }]);
    }
    setActive(null);
    onDone();
    if (coolDown) startStretch('cool-down');
  };

  const discard = () => {
    setActive(null);
    onDone();
  };

  const addExercise = (id: string) => {
    update((w) => ({ ...w, entries: [...w.entries, newEntry(id, logs, undefined, undefined, step)] }));
    setSheet(null);
  };

  // ---------- Finished ----------
  if (!entry || !set) {
    if (active.entries.length === 0)
      return (
        <div className="screen focus">
          <TopBar onQuit={() => setSheet('quit')} done={0} total={0} onList={() => setSheet('pick')} />
          <div className="hero">
            <HeroIcon icon={Dumbbell} />
            <h1>Empty workout</h1>
            <p className="muted">Add an exercise to begin.</p>
          </div>
          <button className="go-button" onClick={() => setSheet('pick')}>+ Add exercise</button>
          {sheet === 'pick' && <ExercisePicker onPick={addExercise} onClose={() => setSheet(null)} />}
          {sheet === 'quit' && <QuitSheet onKeep={() => setSheet(null)} onDiscard={discard} />}
        </div>
      );

    const doneLog: WorkoutLog = {
      id: 'tmp',
      date: new Date().toISOString(),
      entries: active.entries.map((e) => ({ exerciseId: e.exerciseId, sets: e.sets.filter((s) => s.done) })),
    };
    const cov = coverage([doneLog], exercises, new Date(0));
    const volume = active.entries.reduce(
      (n, e) => n + e.sets.filter((s) => s.done).reduce((v, s) => v + s.weight * s.reps, 0),
      0,
    );
    const minutes = Math.max(1, Math.round((Date.now() - new Date(active.startedAt).getTime()) / 60000));
    return (
      <div className="screen focus complete">
        <div className="hero">
          <HeroIcon icon={PartyPopper} tone="green" className="pop" />
          <h1>Workout complete!</h1>
          <p className="muted">{active.title}</p>
        </div>
        <div className="stats">
          <div className="stat"><span className="muted small">Time</span><strong>{minutes} min</strong></div>
          <div className="stat"><span className="muted small">Sets</span><strong>{doneSets}</strong></div>
          <div className="stat"><span className="muted small">Lifted</span><strong>{volume.toLocaleString()} {unit}</strong></div>
        </div>
        <UnlockCards list={newlyEarned(ach, { ...ach, logs: [...logs, doneLog] })} />
        {prs.length > 0 && (
          <div className="card pr-card">
            <h2 className="with-icon"><Trophy size={20} aria-hidden="true" /> New records</h2>
            {prs.map((p, i) => <div key={i}>{p}</div>)}
          </div>
        )}
        <div className="card">
          <h2>Muscles you worked</h2>
          <BodyMap cov={cov} target={3} small />
        </div>
        <button className="go-button" onClick={() => save()}><Check size={26} strokeWidth={3} aria-hidden="true" /> SAVE</button>
        <button className="ghost full" onClick={() => save(true)}><Flower2 size={18} aria-hidden="true" /> Save &amp; cool down: 5 min stretch</button>
      </div>
    );
  }

  // ---------- Current set ----------
  const e = ex(entry.exerciseId);
  const prev = lastTime(logs, entry.exerciseId);
  return (
    <div className="screen focus">
      <TopBar onQuit={() => setSheet('quit')} done={doneSets} total={totalSets} onList={() => setSheet('list')} />

      <div className="exercise-head">
        <p className="eyebrow">
          Exercise {active.entries.filter((x, i) => i <= ei && !x.skipped).length} of{' '}
          {active.entries.filter((x) => !x.skipped).length}
        </p>
        <h1 className="exercise-name">{exerciseName(exercises, entry.exerciseId)}</h1>
        <div className="chips center">
          {e?.primary.map((m) => <span className="chip static" key={m}>{cap(m)}</span>)}
        </div>
        <button className="how-button" onClick={() => setSheet('how')}>
          <CirclePlay size={20} aria-hidden="true" /> How to do it
        </button>
      </div>

      <div className="set-dots">
        {entry.sets.map((s, j) =>
          s.done ? (
            <button key={j} className="set-dot done" onClick={() => setFix(j)} aria-label={`Set ${j + 1} done: ${s.weight} ${unit} × ${s.reps}. Tap to fix`}>
              <Check size={20} strokeWidth={3} aria-hidden="true" />
            </button>
          ) : (
            <span key={j} className={'set-dot' + (j === si ? ' current' : '')}>{j + 1}</span>
          ),
        )}
      </div>
      <p className="center set-label">Set {si + 1} of {entry.sets.length}</p>

      <Stepper label={`Weight (${unit})`} value={set.weight} step={step} onChange={(v) => changeSet('weight', v)} />
      <Stepper label={e?.hold ? 'Seconds' : 'Reps'} value={set.reps} step={1} onChange={(v) => changeSet('reps', v)} />

      <p className="muted small center">
        {prev.length
          ? `Last time: ${prev.map((s) => `${s.weight}×${s.reps}`).join(', ')}${entry.bump ? ` · +${entry.bump} ${unit}, you hit every rep` : ''}`
          : 'First time! Tap the number to type your weight (leave 0 for body weight).'}
      </p>

      <button className="done-button" onClick={finishSet}><Check size={34} strokeWidth={3.5} aria-hidden="true" /> DONE</button>

      <div className="row center-row">
        <button
          className="ghost small"
          onClick={() =>
            update((w) => ({
              ...w,
              entries: w.entries.map((x, i) => (i === ei ? { ...x, sets: [...x.sets, { ...x.sets[x.sets.length - 1], done: false }] } : x)),
            }))
          }
        >
          + Add a set
        </button>
        {entry.sets.filter((s) => !s.done).length > 1 && (
          <button
            className="ghost small"
            onClick={() =>
              update((w) => ({
                ...w,
                entries: w.entries.map((x, i) => (i === ei ? { ...x, sets: x.sets.slice(0, -1) } : x)),
              }))
            }
          >
            − Remove a set
          </button>
        )}
        {remainingExercises > 1 || entry.sets.some((s) => s.done) ? (
          <button
            className="ghost small"
            onClick={() => update((w) => ({ ...w, entries: w.entries.map((x, i) => (i === ei ? { ...x, skipped: true } : x)) }))}
          >
            Skip exercise <SkipForward size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {rest && <RestOverlay seconds={settings.restSeconds} next={rest.next} pr={rest.pr} onClose={closeRest} onUndo={undoSet} />}
      {fix !== null && entry.sets[fix] && (
        <SetEditSheet
          title={`Fix set ${fix + 1}`}
          weight={entry.sets[fix].weight}
          reps={entry.sets[fix].reps}
          unit={unit}
          step={step}
          hold={e?.hold}
          onSave={(weight, reps) =>
            update((w) => ({
              ...w,
              entries: w.entries.map((x, i) => (i !== ei ? x : { ...x, sets: x.sets.map((s, k) => (k === fix ? { ...s, weight, reps } : s)) })),
            }))
          }
          onClose={() => setFix(null)}
        />
      )}

      {sheet === 'list' && (
        <Sheet label="Exercises" onClose={() => setSheet(null)}>
          {(close) => (<>
            <div className="row space">
              <h2>Exercises</h2>
              <button onClick={close}>Close</button>
            </div>
            <ul className="plain overview">
              {active.entries.map((x, i) => {
                const d = x.sets.filter((s) => s.done).length;
                const state = i === ei ? 'now' : x.skipped ? 'skipped' : d === x.sets.length ? 'done' : 'todo';
                return (
                  <li key={i} className={'overview-item ' + state}>
                    <span className="with-icon">
                      <StateIcon state={state} />
                      {exerciseName(exercises, x.exerciseId)}
                      <span className="muted small"> {d}/{x.sets.length}</span>
                    </span>
                    {(state === 'todo' || state === 'skipped') && (
                      <button
                        className="small"
                        onClick={() => {
                          update((w) => {
                            const entries = [...w.entries];
                            const [moved] = entries.splice(i, 1);
                            entries.splice(ei < 0 ? entries.length : Math.min(i < ei ? ei - 1 : ei, entries.length), 0, { ...moved, skipped: false });
                            return { ...w, entries };
                          });
                          setSheet(null);
                        }}
                      >
                        Do now
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <button className="full" onClick={() => setSheet('pick')}>+ Add exercise</button>
          </>)}
        </Sheet>
      )}
      {sheet === 'pick' && (
        <ExercisePicker onPick={addExercise} onClose={() => setSheet(null)} exclude={active.entries.map((x) => x.exerciseId)} />
      )}
      {sheet === 'how' && <TutorialSheet exerciseId={entry.exerciseId} onClose={() => setSheet(null)} />}
      {sheet === 'quit' && (
        <QuitSheet onKeep={() => setSheet(null)} onSave={doneSets > 0 ? () => save() : undefined} onDiscard={discard} />
      )}
    </div>
  );
}

function TopBar({ onQuit, onList, done, total }: { onQuit: () => void; onList: () => void; done: number; total: number }) {
  return (
    <div className="top-bar">
      <button className="icon-button" onClick={onQuit} aria-label="Stop workout"><X size={22} /></button>
      <div className="progress">
        <div style={{ transform: `scaleX(${total ? done / total : 0})` }} />
      </div>
      <button className="icon-button" onClick={onList} aria-label="All exercises"><List size={22} /></button>
    </div>
  );
}

function QuitSheet({ onKeep, onSave, onDiscard }: { onKeep: () => void; onSave?: () => void; onDiscard: () => void }) {
  return (
    <Sheet label="Stop this workout?" onClose={onKeep}>
      {(close) => (<>
        <h2 className="center">Stop this workout?</h2>
        <button className="big-primary full" onClick={close}>Keep going</button>
        {onSave && <button className="full" onClick={onSave}>Finish & save what I did</button>}
        <button className="danger ghost full" onClick={onDiscard}>Throw it away</button>
      </>)}
    </Sheet>
  );
}

function StateIcon({ state }: { state: 'now' | 'done' | 'skipped' | 'todo' }) {
  const p = { size: 22, 'aria-hidden': true } as const;
  if (state === 'done') return <CheckCircle2 {...p} className="state-icon done" />;
  if (state === 'now') return <PlayCircle {...p} className="state-icon now" />;
  if (state === 'skipped') return <SkipForward {...p} className="state-icon" />;
  return <Circle {...p} className="state-icon" />;
}
