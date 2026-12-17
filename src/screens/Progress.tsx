import { useState } from 'react';
import { TrendingUp, Trophy } from 'lucide-react';
import HeroIcon from '../components/HeroIcon';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../store';
import { history, records } from '../lib/records';
import History from './History';

// SVG attributes cannot use var(); read the token instead.
// shortcut: read at render time, so a system theme switch while this screen is open applies on next render.
const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

export default function Progress() {
  const { logs, exercises, settings } = useStore();
  const logged = exercises.filter((e) => logs.some((l) => l.entries.some((x) => x.exerciseId === e.id)));
  const [selected, setSelected] = useState(logged[0]?.id ?? '');

  if (logged.length === 0)
    return (
      <div className="screen">
        <header><h1>Progress</h1></header>
        <div className="hero-card">
          <HeroIcon icon={TrendingUp} />
          <h2>Nothing here yet</h2>
          <p className="muted">Finish your first workout. Your progress and records will show up here.</p>
        </div>
      </div>
    );

  const id = logged.some((e) => e.id === selected) ? selected : logged[0].id;
  const data = history(logs, id);
  const rec = records(logs, id);
  const repPRs = [...rec.repsAtWeight.entries()].sort((a, b) => b[0] - a[0]).slice(0, 8);

  return (
    <div className="screen">
      <header><h1>Progress</h1></header>

      <select value={id} onChange={(e) => setSelected(e.target.value)}>
        {logged.map((e) => (
          <option key={e.id} value={e.id}>{e.name}</option>
        ))}
      </select>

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
              <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }} />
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

      <History />
    </div>
  );
}
