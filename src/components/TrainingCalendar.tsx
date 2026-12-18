import { useStore } from '../store';
import { weekStart } from '../lib/streak';

const WEEKS = 16;
type Kind = 'gym' | 'cal' | 'stretch';
const LABEL: Record<Kind, string> = { gym: 'Gym', cal: 'Calisthenics', stretch: 'Stretch' };

/** The last 16 weeks as a grid (a column per week, Monday on top), coloured by what you did each day. */
export default function TrainingCalendar() {
  const { logs, calLogs, stretchLogs } = useStore();
  const byDay = new Map<string, Kind>();
  // lower priority first, so a gym day shows as gym even if you also stretched
  const mark = (dates: { date: string }[], k: Kind) => dates.forEach((l) => byDay.set(new Date(l.date).toDateString(), k));
  mark(stretchLogs, 'stretch');
  mark(calLogs, 'cal');
  mark(logs, 'gym');

  const today = new Date();
  const start = weekStart(today);
  start.setDate(start.getDate() - 7 * (WEEKS - 1));
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { d, kind: byDay.get(d.toDateString()), future: d > today };
  });
  const counts = { gym: 0, cal: 0, stretch: 0 };
  for (const x of days) if (x.kind) counts[x.kind]++;
  const active = counts.gym + counts.cal + counts.stretch;
  const summary = `Last ${WEEKS} weeks: ${counts.gym} gym days, ${counts.cal} calisthenics days, ${counts.stretch} stretch days.`;

  return (
    <div className="card">
      <div className="row space">
        <h2>Training calendar</h2>
        <span className="muted small">{active} active days</span>
      </div>
      <div className="cal-grid" role="img" aria-label={summary}>
        {days.map(({ d, kind, future }) => (
          <i key={d.toDateString()} className={(kind ?? '') + (future ? ' future' : '') + (d.toDateString() === today.toDateString() ? ' today' : '')} />
        ))}
      </div>
      <div className="cal-legend" aria-hidden="true">
        {(Object.keys(LABEL) as Kind[]).map((k) => (
          <span key={k}><i className={k} /> {LABEL[k]}</span>
        ))}
      </div>
    </div>
  );
}
