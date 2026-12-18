import { useState } from 'react';
import { Check, Scale, Trophy, X } from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../store';
import { history, records } from '../lib/records';
import { daysAgo } from '../lib/coverage';
import Stepper from '../components/Stepper';
import TrainingCalendar from '../components/TrainingCalendar';
import { AchievementGrid } from '../components/Achievements';
import History from './History';

// SVG attributes cannot use var(); read the token instead.
// shortcut: read at render time, so a system theme switch while this screen is open applies on next render.
const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const tooltip = { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' };
const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export default function Progress() {
  return (
    <div className="screen">
      <header><h1>Progress</h1></header>
      <TrainingCalendar />
      <ExerciseProgress />
      <BodyWeight />
      <AchievementGrid />
      <History />
    </div>
  );
}

function ExerciseProgress() {
  const { logs, exercises, settings } = useStore();
  const logged = exercises.filter((e) => logs.some((l) => l.entries.some((x) => x.exerciseId === e.id)));
  const [selected, setSelected] = useState(logged[0]?.id ?? '');

  if (logged.length === 0)
    return (
      <div className="card">
        <h2>Lifts</h2>
        <p className="muted">Finish a gym workout and your strength chart and records will show up here.</p>
      </div>
    );

  const id = logged.some((e) => e.id === selected) ? selected : logged[0].id;
  const data = history(logs, id);
  const rec = records(logs, id);
  const repPRs = [...rec.repsAtWeight.entries()].sort((a, b) => b[0] - a[0]).slice(0, 8);

  return (
    <>
      <h2 className="section-title">Lifts</h2>
      <label className="lift-pick">
        <span className="muted small">Lift</span>
        <select value={id} onChange={(e) => setSelected(e.target.value)}>
          {logged.map((e) => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>
      </label>

      <div className="stats">
        <div className="stat">
          <span className="muted small">Heaviest</span>
          <strong>{rec.maxWeight} {settings.unit}</strong>
        </div>
        <div className="stat">
          <span className="muted small">Max for 1 rep (guess)</span>
          <strong>{rec.bestE1rm} {settings.unit}</strong>
        </div>
        <div className="stat">
          <span className="muted small">Sessions</span>
          <strong>{data.length}</strong>
        </div>
      </div>

      <div className="card chart">
        {data.length < 2 ? (
          <p className="muted">Log this exercise at least twice to see a trend line.</p>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke={css('--chart-grid')} vertical={false} />
              <XAxis dataKey="date" stroke={css('--chart-axis')} fontSize={12} />
              <YAxis stroke={css('--chart-axis')} fontSize={12} domain={['auto', 'auto']} />
              <Tooltip contentStyle={tooltip} />
              <Legend formatter={(v) => <span style={{ color: 'var(--text)' }}>{v}</span>} /* colored swatch, readable text */ />
              <Line type="monotone" dataKey="topWeight" name="Top weight" stroke="#F97316" strokeWidth={2} dot />
              <Line type="monotone" dataKey="e1rm" name="Est. 1RM" stroke="#22C55E" strokeWidth={2} strokeDasharray="4 3" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="card">
        <h2 className="with-icon"><Trophy size={20} aria-hidden="true" /> Personal records</h2>
        <p className="muted small">Your best reps at each weight</p>
        <ul className="plain">
          {repPRs.map(([w, r]) => (
            <li key={w} className="row space">
              <span>{w} {settings.unit}</span>
              <strong>{r} reps</strong>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/** Weigh in (one entry per day; weighing again the same day replaces it) and see the trend. */
function BodyWeight() {
  const { bodyweight, setBodyweight, settings } = useStore();
  const sorted = [...bodyweight].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted[sorted.length - 1];
  const [value, setValue] = useState(last?.weight ?? (settings.unit === 'kg' ? 70 : 160));
  const today = new Date().toDateString();
  const loggedToday = last && new Date(last.date).toDateString() === today;
  const step = settings.unit === 'kg' ? 0.5 : 1;

  const log = () => {
    if (!(value > 0)) return;
    setBodyweight((w) => [...w.filter((x) => new Date(x.date).toDateString() !== today), { date: new Date().toISOString(), weight: value }]);
  };

  // change over the last 30 days: today's weight vs the closest weigh-in at or before 30 days ago (or the first one)
  const since = daysAgo(30);
  const then = [...sorted].reverse().find((x) => new Date(x.date) <= since) ?? sorted[0];
  const diff = last && then && then !== last ? Math.round((last.weight - then.weight) * 10) / 10 : null;
  const days = then ? Math.min(30, Math.round((Date.now() - new Date(then.date).getTime()) / 864e5)) : 0;
  const data = sorted.slice(-60).map((x) => ({ date: shortDate(x.date), weight: x.weight }));

  return (
    <div className="card">
      <div className="row space">
        <h2 className="with-icon"><Scale size={20} aria-hidden="true" /> Body weight</h2>
        {diff !== null && (
          <span className="muted small">
            <strong style={{ color: 'var(--text)' }}>{diff > 0 ? '+' : diff < 0 ? '−' : '±'}{Math.abs(diff)} {settings.unit}</strong> in {days} day{days === 1 ? '' : 's'}
          </span>
        )}
      </div>
      {data.length >= 2 ? (
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke={css('--chart-grid')} vertical={false} />
            <XAxis dataKey="date" stroke={css('--chart-axis')} fontSize={12} />
            <YAxis stroke={css('--chart-axis')} fontSize={12} domain={['auto', 'auto']} />
            <Tooltip contentStyle={tooltip} formatter={(v) => [`${v} ${settings.unit}`, 'Weight']} />
            <Line type="monotone" dataKey="weight" stroke="#F97316" strokeWidth={2} dot />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <p className="muted small">{last ? 'Weigh in again on another day to see your trend.' : 'Weigh in now and then to see your trend. It stays on this phone.'}</p>
      )}
      <Stepper label={`Today's weight (${settings.unit})`} value={value} step={step} onChange={setValue} />
      <button className="primary full" onClick={log}>
        <Check size={18} strokeWidth={3} aria-hidden="true" /> {loggedToday ? 'Update today' : 'Log weight'}
      </button>
      {sorted.length > 0 && (
        <details>
          <summary className="muted small">Recent weigh-ins</summary>
          <ul className="plain">
            {sorted.slice(-10).reverse().map((x) => (
              <li key={x.date} className="row space">
                <span>{shortDate(x.date)}: <strong>{x.weight} {settings.unit}</strong></span>
                <button
                  className="ghost small"
                  aria-label={`Delete weigh-in on ${shortDate(x.date)}`}
                  onClick={() => setBodyweight((w) => w.filter((y) => y.date !== x.date))}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
