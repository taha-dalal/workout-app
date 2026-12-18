import { useState } from 'react';
import { exerciseName, useStore } from '../store';
import SetEditSheet from '../components/SetEditSheet';
import { weightStep } from '../lib/startWorkout';

const PAGE = 10;

/** Past workouts list, shown at the bottom of the Progress screen. Tap a set to fix it. */
export default function History() {
  const { logs, setLogs, routine, exercises, settings } = useStore();
  const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));
  const [shown, setShown] = useState(PAGE);
  const [fix, setFix] = useState<{ log: string; e: number; s: number } | null>(null);

  const editLog = (id: string, f: (entries: (typeof logs)[number]['entries']) => (typeof logs)[number]['entries']) =>
    setLogs((l) => l.map((x) => (x.id === id ? { ...x, entries: f(x.entries) } : x)));

  const fixing = fix && logs.find((l) => l.id === fix.log);
  const fixSet = fixing && fix ? fixing.entries[fix.e]?.sets[fix.s] : null;

  return (
    <>
      {sorted.length > 0 && <h2 className="section-title">Past workouts</h2>}

      {sorted.slice(0, shown).map((log) => {
        const day = routine.find((d) => d.id === log.routineDayId);
        const totalSets = log.entries.reduce((n, e) => n + e.sets.length, 0);
        const volume = log.entries.reduce((n, e) => n + e.sets.reduce((v, s) => v + s.weight * s.reps, 0), 0);
        return (
          <details className="card" key={log.id}>
            <summary>
              <div>
                <strong>{day?.name ?? 'Workout'}</strong>
                <div className="muted small">
                  {new Date(log.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                  {' · '}{totalSets} sets · {volume.toLocaleString()} {settings.unit} volume
                </div>
              </div>
            </summary>
            <ul className="plain">
              {log.entries.map((e, i) => (
                <li key={i}>
                  <strong>{exerciseName(exercises, e.exerciseId)}</strong>
                  <div className="set-chips">
                    {e.sets.map((s, j) => (
                      <button
                        key={j}
                        className="small"
                        onClick={() => setFix({ log: log.id, e: i, s: j })}
                        aria-label={`Fix set ${j + 1}: ${s.weight} ${settings.unit} × ${s.reps}`}
                      >
                        {s.weight}×{s.reps}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <button
              className="danger ghost small"
              onClick={() => confirm('Delete this workout?') && setLogs((l) => l.filter((x) => x.id !== log.id))}
            >
              Delete workout
            </button>
          </details>
        );
      })}

      {sorted.length > shown && (
        <button className="full" onClick={() => setShown((n) => n + PAGE)}>
          Show more ({sorted.length - shown} older)
        </button>
      )}

      {fix && fixing && fixSet && (
        <SetEditSheet
          title={`Fix set: ${exerciseName(exercises, fixing.entries[fix.e].exerciseId)}`}
          weight={fixSet.weight}
          reps={fixSet.reps}
          unit={settings.unit}
          step={weightStep(settings.unit)}
          hold={exercises.find((x) => x.id === fixing.entries[fix.e].exerciseId)?.hold}
          onSave={(weight, reps) =>
            editLog(fix.log, (en) =>
              en.map((x, i) => (i !== fix.e ? x : { ...x, sets: x.sets.map((s, j) => (j === fix.s ? { weight, reps } : s)) })),
            )
          }
          onDelete={() => {
            const left = fixing.entries
              .map((x, i) => (i !== fix.e ? x : { ...x, sets: x.sets.filter((_, j) => j !== fix.s) }))
              .filter((x) => x.sets.length > 0);
            if (left.length === 0) {
              if (confirm('That was the only set. Delete the whole workout?')) setLogs((l) => l.filter((x) => x.id !== fix.log));
            } else editLog(fix.log, () => left);
          }}
          onClose={() => setFix(null)}
        />
      )}
    </>
  );
}
