import { Check, ChevronRight, Flower2, Dumbbell, Flame, Moon, PartyPopper, Play, Sparkles, Trophy } from 'lucide-react';
import { cap, estMinutes, useStore, WEEKDAY_NAMES } from '../store';
import { coverage, daysAgo } from '../lib/coverage';
import { muscleWorkout, routineWorkout, suggestedWorkout, weightStep } from '../lib/startWorkout';
import { MUSCLES } from '../types';
import BodyMap from '../components/BodyMap';
import HeroIcon from '../components/HeroIcon';
import { daysTrained, weekGoal, weekStart, weekStreak } from '../lib/streak';
import MoveDemo from '../components/MoveDemo';
import { routineMinutes, STRETCH_ROUTINES } from '../data/stretches';

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export default function Today({ goToBody }: { goToBody: () => void }) {
  const { routine, logs, calLogs, exercises, settings, setActive, startStretch } = useStore();
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const todays = routine.find((d) => d.weekdays.includes(now.getDay()) && d.exerciseIds.length > 0);
  const streak = weekStreak(logs, now);
  const trainedToday = logs.some((l) => sameDay(new Date(l.date), now));

  // next scheduled workout (for rest days)
  let next: { day: (typeof routine)[number]; in: number } | null = null;
  for (let i = 1; i <= 7 && !next; i++) {
    const wd = (now.getDay() + i) % 7;
    const d = routine.find((r) => r.weekdays.includes(wd) && r.exerciseIds.length > 0);
    if (d) next = { day: d, in: i };
  }

  const cov = coverage(logs, exercises, daysAgo(7, now));
  const missed = MUSCLES.filter((m) => cov[m] === 0);
  const quick = () => {
    // every muscle at goal: train the least-trained one anyway
    const least = [...MUSCLES].sort((a, b) => cov[a] - cov[b])[0];
    const step = weightStep(settings.unit);
    setActive(suggestedWorkout(logs, exercises, settings.weeklySetTarget, step) ?? muscleWorkout(least, logs, exercises, step));
  };

  // gym and calisthenics both count as a workout
  const workoutDates = [...logs, ...calLogs].map((l) => l.date);
  const goal = weekGoal(settings, routine);
  const doneThisWeek = daysTrained(workoutDates, weekStart(now));

  // this week, Monday first
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      date: d,
      letter: WEEKDAY_NAMES[d.getDay()][0],
      trained: workoutDates.some((x) => sameDay(new Date(x), d)),
      planned: routine.some((r) => r.weekdays.includes(d.getDay()) && r.exerciseIds.length > 0),
      today: sameDay(d, now),
    };
  });

  const muscleList = (ids: string[]) =>
    [...new Set(ids.flatMap((id) => exercises.find((e) => e.id === id)?.primary ?? []))];

  return (
    <div className="screen">
      <header>
        <p className="muted">{WEEKDAY_NAMES[now.getDay()]}, {now.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</p>
        <h1>{greeting}</h1>
        {logs.length > 0 && (
          <div className="badges">
            <span className="badge flame">
              <Flame size={18} aria-hidden="true" /> {streak}-week streak
            </span>
            <span className="badge">
              <Dumbbell size={18} aria-hidden="true" /> {logs.length} workout{logs.length === 1 ? '' : 's'}
            </span>
          </div>
        )}
      </header>

      {trainedToday ? (
        <div className="hero-card success">
          <HeroIcon icon={PartyPopper} tone="green" />
          <h2>All done for today!</h2>
          <p>Great job. Rest up and come back {next ? (next.in === 1 ? 'tomorrow' : `on ${WEEKDAY_NAMES[(now.getDay() + next.in) % 7]}`) : 'soon'}.</p>
        </div>
      ) : todays ? (
        <div className="hero-card">
          <p className="eyebrow">Today's workout</p>
          <h2 className="hero-title">{todays.name}</h2>
          <p className="muted">
            {todays.exerciseIds.length} exercises · about {estMinutes(todays.exerciseIds.length, todays.targetSets)} min
          </p>
          <div className="chips">
            {muscleList(todays.exerciseIds).map((m) => (
              <span className="chip static" key={m}>{cap(m)}</span>
            ))}
          </div>
          <button className="go-button" onClick={() => setActive(routineWorkout(todays, logs, weightStep(settings.unit)))}>
            <Play size={26} fill="currentColor" aria-hidden="true" /> START
          </button>
        </div>
      ) : (
        <div className="hero-card">
          <HeroIcon icon={Moon} tone="muted" />
          <h2>Rest day</h2>
          <p className="muted">
            {next ? `Next up: ${next.day.name} ${next.in === 1 ? 'tomorrow' : 'on ' + WEEKDAY_NAMES[(now.getDay() + next.in) % 7]}.` : 'Nothing planned today.'}
          </p>
          <button className="go-button secondary" onClick={quick}>
            Work out anyway
          </button>
          <p className="muted small center">We'll pick exercises for the muscles you've missed.</p>
        </div>
      )}

      <div className="card">
        <div className="row space week-head">
          <div>
            <h2>This week</h2>
            <p className="muted small">
              {doneThisWeek >= goal ? 'Weekly goal reached. Nice!' : `${goal - doneThisWeek} more to reach your goal`}
            </p>
          </div>
          <GoalRing done={doneThisWeek} goal={goal} />
        </div>
        <div className="week-strip">
          {week.map((d, i) => (
            <div key={i} className={'week-day' + (d.today ? ' today' : '')}>
              <span className="muted small">{d.letter}</span>
              <span className={'dot' + (d.trained ? ' trained' : d.planned ? ' planned' : '')}>
                {d.trained && <Check size={20} strokeWidth={3} aria-label="Done" />}
              </span>
            </div>
          ))}
        </div>
        {!week.some((d) => d.trained) && <p className="muted small center">Circles show your workout days. They turn green when you finish one.</p>}
      </div>

      <button className="card body-preview" onClick={goToBody}>
        <div className="body-preview-map">
          <BodyMap cov={cov} target={settings.weeklySetTarget} small />
        </div>
        <div className="body-preview-text">
          <h2>Your muscles this week</h2>
          {missed.length === MUSCLES.length ? (
            <p className="muted">Work out and watch your body light up.</p>
          ) : missed.length > 0 ? (
            <p className="muted">Not trained yet: <strong className="warn-text">{missed.map(cap).join(', ')}</strong></p>
          ) : (
            <p className="success-text"><Trophy size={16} aria-hidden="true" /> Every muscle trained!</p>
          )}
          <span className="link">See details <ChevronRight size={16} aria-hidden="true" /></span>
        </div>
      </button>

      <section className="card stretch-card" aria-labelledby="stretch-h">
        <h2 id="stretch-h" className="with-icon"><Flower2 size={20} aria-hidden="true" /> Stretch</h2>
        <p className="muted small">Guided routines with a voice coach. Pick one and follow along.</p>
        <div className="routine-scroll">
          {STRETCH_ROUTINES.map((r) => (
            <button key={r.id} className="routine-tile" onClick={() => startStretch(r.id)}>
              <span className="routine-thumb" aria-hidden="true">
                <MoveDemo move={r.items[0].move} equip="body" label={r.items[0].name} thumb />
              </span>
              <strong>{r.name}</strong>
              <span className="muted small">{routineMinutes(r)} min · {r.blurb}</span>
            </button>
          ))}
        </div>
      </section>

      {!trainedToday && todays && missed.length > 0 && missed.length < MUSCLES.length && (
        <button className="ghost full" onClick={quick}>
          <Sparkles size={18} aria-hidden="true" /> Or do a quick workout for missed muscles
        </button>
      )}
    </div>
  );
}

/** Weekly goal progress: a ring that fills (and turns green) as you train. */
function GoalRing({ done, goal }: { done: number; goal: number }) {
  const r = 26;
  const circ = 2 * Math.PI * r;
  const frac = Math.min(1, done / goal);
  return (
    <div className={'goal-ring' + (frac >= 1 ? ' hit' : '')} role="img" aria-label={`${done} of ${goal} workouts this week`}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx={32} cy={32} r={r} className="goal-track" />
        <circle cx={32} cy={32} r={r} className="goal-fill" strokeDasharray={circ} strokeDashoffset={circ * (1 - frac)} transform="rotate(-90 32 32)" />
      </svg>
      <span><strong>{Math.min(done, 99)}</strong>/{goal}</span>
    </div>
  );
}
