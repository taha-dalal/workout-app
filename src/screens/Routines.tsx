import Sheet from "../components/Sheet";
import { useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronRight, ChevronUp, Moon, Plus, Settings as SettingsIcon, Sun, MonitorSmartphone, X, Download, Upload, ShieldCheck, RotateCcw } from 'lucide-react';
import { readBackup, restoreBackup, shareBackup } from '../lib/backup';
import { exerciseName, useStore, WEEKDAY_NAMES } from '../store';
import { uid } from '../storage';
import type { RoutineDay } from '../types';
import ExercisePicker from '../components/ExercisePicker';
import Stepper from '../components/Stepper';
import { weekGoal } from '../lib/streak';

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

export default function Routines({ onRestart }: { onRestart: () => void }) {
  const { routine, setRoutine, settings, setSettings } = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [choosingFor, setChoosingFor] = useState<number | null>(null);

  const updateDay = (id: string, patch: Partial<RoutineDay>) =>
    setRoutine((r) => r.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  /** Put workout `id` (or rest if null) on weekday `wd`. */
  const assign = (wd: number, id: string | null) =>
    setRoutine((r) =>
      r.map((d) => ({
        ...d,
        weekdays: d.id === id ? [...new Set([...d.weekdays, wd])].sort() : d.weekdays.filter((x) => x !== wd),
      })),
    );

  const newWorkout = (wd?: number) => {
    const id = uid();
    setRoutine((r) => [
      ...r,
      { id, name: `Workout ${r.length + 1}`, weekdays: wd === undefined ? [] : [wd], exerciseIds: [], targetSets: 3, targetReps: 10 },
    ]);
    setEditing(id);
  };

  const day = routine.find((d) => d.id === editing);
  if (day) return <WorkoutEditor day={day} onBack={() => setEditing(null)} update={(p) => updateDay(day.id, p)} />;

  return (
    <div className="screen">
      <header>
        <h1>My Plan</h1>
        <p className="muted">Tap a day to change what you do on it.</p>
      </header>

      <div className="card no-pad">
        {WEEK_ORDER.map((wd) => {
          const w = routine.find((d) => d.weekdays.includes(wd));
          return (
            <button key={wd} className="list-row" onClick={() => setChoosingFor(wd)}>
              <span className="list-row-title">{WEEKDAY_NAMES[wd]}</span>
              <span className={w ? 'pill' : 'pill rest'}>{w ? w.name : <><Moon size={14} aria-hidden="true" /> Rest</>}</span>
              <ChevronRight size={22} className="chev" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <h2 className="section-title">My workouts</h2>
      <div className="card no-pad">
        {routine.map((d) => (
          <button key={d.id} className="list-row" onClick={() => setEditing(d.id)}>
            <span className="list-row-title">
              {d.name}
              <span className="muted small block">
                {d.exerciseIds.length} exercises
                {d.weekdays.length > 0 && ' · ' + WEEK_ORDER.filter((x) => d.weekdays.includes(x)).map((x) => WEEKDAY_NAMES[x].slice(0, 3)).join(', ')}
              </span>
            </span>
            <span className="link">Edit</span>
            <ChevronRight size={22} className="chev" aria-hidden="true" />
          </button>
        ))}
        <button className="list-row add" onClick={() => newWorkout()}>
          <Plus size={20} aria-hidden="true" /> New workout
        </button>
      </div>

      <BackupCard />

      <details className="card">
        <summary><h2 className="with-icon"><SettingsIcon size={20} aria-hidden="true" /> Settings</h2><ChevronDown size={20} className="chev" aria-hidden="true" /></summary>
        <Stepper
          label="Rest between sets (seconds)"
          value={settings.restSeconds}
          step={15}
          min={15}
          onChange={(v) => setSettings((s) => ({ ...s, restSeconds: v }))}
        />
        <Stepper
          label="Workouts per week goal"
          value={weekGoal(settings, routine)}
          step={1}
          min={1}
          onChange={(v) => setSettings((s) => ({ ...s, weeklyGoal: Math.min(7, v) }))}
        />
        <Stepper
          label="Weekly sets goal for each muscle"
          value={settings.weeklySetTarget}
          step={1}
          min={1}
          onChange={(v) => setSettings((s) => ({ ...s, weeklySetTarget: v }))}
        />
        <div className="segmented">
          {(['lb', 'kg'] as const).map((u) => (
            <button key={u} aria-pressed={settings.unit === u} className={settings.unit === u ? 'on' : ''} onClick={() => setSettings((s) => ({ ...s, unit: u }))}>
              {u === 'lb' ? 'Pounds (lb)' : 'Kilos (kg)'}
            </button>
          ))}
        </div>
        <span className="stepper-label">Appearance</span>
        <div className="segmented">
          {([
            ['system', 'Auto', MonitorSmartphone],
            ['light', 'Light', Sun],
            ['dark', 'Dark', Moon],
          ] as const).map(([t, label, Icon]) => {
            const on = (settings.theme ?? 'system') === t;
            return (
              <button key={t} aria-pressed={on} className={on ? 'on' : ''} onClick={() => setSettings((s) => ({ ...s, theme: t }))}>
                <Icon size={18} aria-hidden="true" /> {label}
              </button>
            );
          })}
        </div>
        <button
          className="danger ghost full"
          onClick={() => confirm('Replace your plan with a new one? Your workout history is kept.') && onRestart()}
        >
          Start over with a new plan
        </button>
      </details>

      {choosingFor !== null && (
        <Sheet label={`Choose a workout for ${WEEKDAY_NAMES[choosingFor]}`} onClose={() => setChoosingFor(null)}>
            <h2>What do you do on {WEEKDAY_NAMES[choosingFor]}?</h2>
            {routine.map((d) => (
              <button
                key={d.id}
                className={'big-choice' + (d.weekdays.includes(choosingFor) ? ' selected' : '')}
                onClick={() => {
                  assign(choosingFor, d.id);
                  setChoosingFor(null);
                }}
              >
                {d.name}
              </button>
            ))}
            <button
              className={'big-choice' + (!routine.some((d) => d.weekdays.includes(choosingFor)) ? ' selected' : '')}
              onClick={() => {
                assign(choosingFor, null);
                setChoosingFor(null);
              }}
            >
              <Moon size={20} aria-hidden="true" /> Rest
            </button>
            <button
              className="ghost full"
              onClick={() => {
                assign(choosingFor, null);
                newWorkout(choosingFor);
                setChoosingFor(null);
              }}
            >
              <Plus size={20} aria-hidden="true" /> Make a new workout for this day
            </button>
        </Sheet>
      )}
    </div>
  );
}

function WorkoutEditor({
  day,
  onBack,
  update,
}: {
  day: RoutineDay;
  onBack: () => void;
  update: (p: Partial<RoutineDay>) => void;
}) {
  const { exercises, setRoutine } = useStore();
  const [picking, setPicking] = useState(false);

  const move = (i: number, dir: -1 | 1) => {
    const ids = [...day.exerciseIds];
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    update({ exerciseIds: ids });
  };

  return (
    <div className="screen">
      <button className="ghost back" onClick={onBack}><ArrowLeft size={18} aria-hidden="true" /> Back to plan</button>
      <input className="title-input" value={day.name} onChange={(e) => update({ name: e.target.value })} aria-label="Workout name" />

      <div className="card">
        <h2>Exercises</h2>
        {day.exerciseIds.length === 0 && <p className="muted">No exercises yet. Add some below.</p>}
        <ol className="exercise-list">
          {day.exerciseIds.map((id, i) => (
            <li key={id}>
              <span>{exerciseName(exercises, id)}</span>
              <span className="row tight">
                <button className="ghost small" onClick={() => move(i, -1)} aria-label={`Move ${exerciseName(exercises, id)} up`} disabled={i === 0}><ChevronUp size={20} /></button>
                <button className="ghost small" onClick={() => move(i, 1)} aria-label={`Move ${exerciseName(exercises, id)} down`} disabled={i === day.exerciseIds.length - 1}><ChevronDown size={20} /></button>
                <button className="ghost small danger" onClick={() => update({ exerciseIds: day.exerciseIds.filter((x) => x !== id) })} aria-label={`Remove ${exerciseName(exercises, id)}`}><X size={20} /></button>
              </span>
            </li>
          ))}
        </ol>
        <button className="primary full" onClick={() => setPicking(true)}><Plus size={20} aria-hidden="true" /> Add exercise</button>
      </div>

      <div className="card">
        <Stepper label="Sets per exercise" value={day.targetSets} step={1} min={1} onChange={(v) => update({ targetSets: v })} />
        <Stepper label="Reps per set" value={day.targetReps} step={1} min={1} onChange={(v) => update({ targetReps: v })} />
      </div>

      <button
        className="danger ghost full"
        onClick={() => {
          if (confirm(`Delete "${day.name}"?`)) {
            setRoutine((r) => r.filter((d) => d.id !== day.id));
            onBack();
          }
        }}
      >
        Delete this workout
      </button>

      {picking && (
        <ExercisePicker
          exclude={day.exerciseIds}
          onClose={() => setPicking(false)}
          onPick={(id) => {
            update({ exerciseIds: [...day.exerciseIds, id] });
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}

const LAST = 'workout-app-lastBackup'; // outside the app's prefix, so it isn't inside backups

/** Save everything to a file, or bring it back from one (new phone, cleared browser). */
function BackupCard() {
  const file = useRef<HTMLInputElement>(null);
  const [last, setLast] = useState(() => localStorage.getItem(LAST));
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const { logs, calLogs } = useStore();

  const save = async () => {
    if (await shareBackup()) {
      const now = new Date().toISOString();
      localStorage.setItem(LAST, now);
      setLast(now);
      setMsg({ text: 'Backup saved. Keep the file somewhere safe, like iCloud, Google Drive or email.' });
    }
  };

  const restore = async (f: File) => {
    try {
      const data = readBackup(await f.text());
      const n = (Array.isArray(data.logs) ? data.logs.length : 0) + (Array.isArray(data.calLogs) ? data.calLogs.length : 0);
      if (!confirm(`Restore this backup (${n} workouts)? It replaces everything on this device.`)) return;
      restoreBackup(data);
      location.reload();
    } catch (e) {
      setMsg({ text: (e as Error).message, bad: true });
    }
  };

  const days = last ? Math.floor((Date.now() - Date.parse(last)) / 864e5) : null;
  return (
    <div className="card backup-card">
      <h2 className="with-icon"><ShieldCheck size={20} aria-hidden="true" /> Backup</h2>
      <p className="muted small">
        Your progress lives only on this device ({logs.length + calLogs.length} workouts). Save a backup so you never lose it
        if you clear your browser or get a new phone.
      </p>
      <p className="small">
        {days === null ? 'No backup yet.' : `Last backup: ${days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`}.`}
      </p>
      <div className="row">
        <button className="big-primary" onClick={save}><Download size={20} aria-hidden="true" /> Save backup</button>
        <button className="big-secondary" onClick={() => file.current?.click()}><Upload size={20} aria-hidden="true" /> Restore</button>
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = ''; // same file can be picked again
          if (f) restore(f);
        }}
      />
      {msg && <p className={'small ' + (msg.bad ? 'error-text' : 'ok-text')} role="status">{msg.text}</p>}
      <button
        className="danger ghost full"
        onClick={() => {
          if (!confirm("Erase all workouts, plans, weigh-ins and settings on this phone? This can't be undone. Save a backup first if you might want it.")) return;
          restoreBackup({});
          localStorage.removeItem(LAST);
          sessionStorage.clear();
          location.reload();
        }}
      >
        <RotateCcw size={18} aria-hidden="true" /> Reset app
      </button>
    </div>
  );
}
