import { useState } from 'react';
import { CheckCircle2, CirclePlay, Lock, Play, Trophy } from 'lucide-react';
import MoveDemo from '../components/MoveDemo';
import TutorialSheet from '../components/TutorialSheet';
import { bestSet, calExercise, newSession, SKILLS, skillLevel, type CalLog, type Level, type Skill } from '../data/calisthenics';
import { TUTORIALS } from '../data/tutorials';
import { useStore } from '../store';
import { daysAgo } from '../lib/coverage';

const name = (id: string) => calExercise(id)?.name ?? id;
const unit = (id: string) => (calExercise(id)?.hold ? 'sec' : 'reps');
const current = (s: Skill, logs: CalLog[]) => s.levels[Math.min(skillLevel(s, logs), s.levels.length - 1)];

/** Bodyweight skills as step-by-step ladders. Separate from gym workouts. */
export default function Calisthenics() {
  const { calLogs, setCalActive } = useStore();
  const [how, setHow] = useState<string | null>(null);

  const week = calLogs.filter((l) => new Date(l.date) >= daysAgo(7));
  // holds are seconds, not reps
  const weekReps = week.reduce((n, l) => n + l.entries.reduce((m, e) => m + (unit(e.id) === 'reps' ? e.sets.reduce((a, b) => a + b, 0) : 0), 0), 0);
  const unlocked = SKILLS.reduce((n, s) => n + skillLevel(s, calLogs), 0);
  const steps = SKILLS.reduce((n, s) => n + s.levels.length, 0);
  const today = SKILLS.map((s) => current(s, calLogs));

  return (
    <div className="screen">
      <header>
        <h1>Calisthenics</h1>
        <p className="muted">Bodyweight skills, one step at a time. Beat a step's goal in one set to unlock the next.</p>
      </header>

      <div className="stats">
        <div className="stat"><span className="muted small">Reps, last 7 days</span><strong>{weekReps}</strong></div>
        <div className="stat"><span className="muted small">Sessions</span><strong>{week.length}</strong></div>
        <div className="stat"><span className="muted small">Steps beaten</span><strong>{unlocked}/{steps}</strong></div>
      </div>

      <div className="hero-card">
        <p className="eyebrow">Today's session</p>
        <p className="muted small">Your current step in every skill, 3 sets each.</p>
        <button className="go-button" onClick={() => setCalActive(newSession('Calisthenics', today))}>
          START <Play size={24} fill="currentColor" aria-hidden="true" />
        </button>
      </div>

      {SKILLS.map((s) => (
        <SkillCard key={s.id} skill={s} onHow={setHow} onTrain={(l) => setCalActive(newSession(`${s.name}: ${name(l.id)}`, [l]))} />
      ))}

      {calLogs.length > 0 && (
        <div className="card">
          <h2>Recent sessions</h2>
          <ul className="plain">
            {calLogs.slice(-5).reverse().map((l) => (
              <li key={l.id} className="row space">
                <span>{new Date(l.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                <span className="muted small">{l.entries.map((e) => `${name(e.id)} ${Math.max(...e.sets)}`).join(' · ')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {how && <TutorialSheet exerciseId={how} onClose={() => setHow(null)} />}
    </div>
  );
}

function SkillCard({ skill, onHow, onTrain }: { skill: Skill; onHow: (id: string) => void; onTrain: (l: Level) => void }) {
  const { calLogs } = useStore();
  const level = skillLevel(skill, calLogs);
  const mastered = level >= skill.levels.length;
  const now = current(skill, calLogs);
  const best = bestSet(calLogs, now.id);
  const tut = TUTORIALS[now.id];

  return (
    <section className="card skill" aria-label={`${skill.name} skill`}>
      <div className="row space">
        <div>
          <h2>{skill.name}</h2>
          <p className="muted small">{skill.blurb}</p>
        </div>
        <span className="badge">{mastered ? 'Mastered' : `Step ${level + 1} of ${skill.levels.length}`}</span>
      </div>

      <div className="skill-steps" aria-hidden="true">
        {skill.levels.map((l, i) => <span key={l.id} className={i < level ? 'done' : i === level ? 'now' : ''} />)}
      </div>

      <div className="skill-now">
        <button className="skill-thumb" onClick={() => onHow(now.id)} aria-label={`How to do ${name(now.id)}`}>
          {tut && <MoveDemo move={tut.move} equip={tut.equip} label={name(now.id)} thumb />}
        </button>
        <div>
          <p className="eyebrow">{mastered ? <><Trophy size={14} aria-hidden="true" /> All done</> : 'Your step'}</p>
          <h3>{name(now.id)}</h3>
          <p className="small">
            Goal: <strong>{now.goal} {unit(now.id)}</strong> in one set
          </p>
          <div className="bar" role="progressbar" aria-label="Progress to goal" aria-valuemin={0} aria-valuemax={now.goal} aria-valuenow={Math.min(best, now.goal)}>
            <div style={{ transform: `scaleX(${Math.min(1, best / now.goal)})`, background: 'var(--green)' }} />
          </div>
          <p className="muted small">Best: {best} {unit(now.id)}</p>
        </div>
      </div>

      <div className="row">
        <button className="full" onClick={() => onHow(now.id)}><CirclePlay size={18} aria-hidden="true" /> How to</button>
        <button className="primary full" onClick={() => onTrain(now)}><Play size={18} fill="currentColor" aria-hidden="true" /> Train</button>
      </div>

      <details className="skill-all">
        <summary>All steps</summary>
        <ol>
          {skill.levels.map((l, i) => (
            <li key={l.id}>
              <button className="list-row" onClick={() => onHow(l.id)}>
                {i < level ? (
                  <CheckCircle2 size={20} className="state-icon done" aria-label="Done" />
                ) : i === level ? (
                  <CirclePlay size={20} className="state-icon now" aria-label="Current step" />
                ) : (
                  <Lock size={18} className="state-icon" aria-label="Locked" />
                )}
                <span className="list-row-title">{name(l.id)}</span>
                <span className="muted small">{l.goal} {unit(l.id)}</span>
              </button>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
