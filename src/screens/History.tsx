import { exerciseName, useStore } from '../store';

/** Past workouts list, shown at the bottom of the Progress screen. */
export default function History() {
  const { logs, setLogs, routine, exercises, settings } = useStore();
  const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="screen">
      {sorted.length > 0 && <h2 className="section-title">Past workouts</h2>}

      {sorted.map((log) => {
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
                  <div className="muted small">{e.sets.map((s) => `${s.weight}×${s.reps}`).join(', ')}</div>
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
    </div>
  );
}
