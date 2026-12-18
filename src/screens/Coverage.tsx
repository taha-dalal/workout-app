import Sheet from "../components/Sheet";
import { useRef, useState } from 'react';
import { Check, Dumbbell, Play, RotateCcw, X } from 'lucide-react';
import { cap, useStore } from '../store';
import { coverage, daysAgo } from '../lib/coverage';
import { ago, lastTrained, recovery, topExercises, weeklySets, type Recovery } from '../lib/muscleStats';
import { muscleWorkout, weightStep } from '../lib/startWorkout';
import { MUSCLES, type MuscleGroup } from '../types';
import { BACK, FRONT } from '../data/bodyPaths';
import BodyMap, { heatColor, Legend } from '../components/BodyMap';

const GROUPS: [string, MuscleGroup[]][] = [
  ['Upper body', ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms']],
  ['Core', ['core']],
  ['Lower body', ['glutes', 'quads', 'hamstrings', 'calves']],
];

const REC: Record<Recovery, { color: string; label: string }> = {
  just: { color: '#ef4444', label: 'Just worked' },
  recovering: { color: '#f59e0b', label: 'Recovering' },
  ready: { color: '#22c55e', label: 'Ready' },
};

const onSide = (m: MuscleGroup, side: 'front' | 'back') => (side === 'front' ? FRONT : BACK).some((p) => p.muscle === m);

export default function CoverageScreen() {
  const { logs, exercises, settings } = useStore();
  const [mode, setMode] = useState<'trained' | 'recovery'>('trained');
  const [range, setRange] = useState<7 | 14 | 30>(7);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [selected, setSelected] = useState<MuscleGroup | null>(null);

  const cov = coverage(logs, exercises, daysAgo(range));
  const target = Math.round((settings.weeklySetTarget * range) / 7);
  const last = lastTrained(logs, exercises);
  const rec = Object.fromEntries(MUSCLES.map((m) => [m, recovery(last[m])])) as Record<MuscleGroup, Recovery>;

  const open = (m: MuscleGroup) => {
    if (!onSide(m, side)) setSide(side === 'front' ? 'back' : 'front');
    setSelected(m);
  };

  const count = (r: Recovery) => MUSCLES.filter((m) => rec[m] === r).length;
  // quick picks under the figure: furthest below goal, or ready to train
  const focus =
    mode === 'trained'
      ? MUSCLES.filter((m) => cov[m] < target).sort((a, b) => cov[a] - cov[b]).slice(0, 3)
      : MUSCLES.filter((m) => rec[m] === 'ready').slice(0, 4);
  const flipSide = () => setSide(side === 'front' ? 'back' : 'front');
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const goalHit = MUSCLES.filter((m) => cov[m] >= target).length;

  return (
    <div className="screen">
      <header>
        <h1>Your Body</h1>
        <p className="muted">
          {mode === 'trained' ? 'How much each muscle has been trained.' : 'Which muscles are ready to train today.'}
        </p>
      </header>

      <div className="segmented">
        <button aria-pressed={mode === 'trained'} className={mode === 'trained' ? 'on' : ''} onClick={() => setMode('trained')}>
          <Dumbbell size={18} aria-hidden="true" /> Trained
        </button>
        <button aria-pressed={mode === 'recovery'} className={mode === 'recovery' ? 'on' : ''} onClick={() => setMode('recovery')}>
          <RotateCcw size={18} aria-hidden="true" /> Recovery
        </button>
      </div>

      <div className="card body-stage">
        <div className="stage-top">
          {mode === 'trained' ? (
            <div className="score">
              <strong>{goalHit}</strong>
              <span className="muted"> / {MUSCLES.length} hit goal</span>
            </div>
          ) : (
            <div className="score">
              <strong>{count('ready')}</strong>
              <span className="muted"> / {MUSCLES.length} ready</span>
            </div>
          )}
          <div className="segmented mini" role="group" aria-label="Body side">
            {(['front', 'back'] as const).map((s) => (
              <button key={s} aria-pressed={side === s} className={side === s ? 'on' : ''} onClick={() => setSide(s)}>
                {cap(s)}
              </button>
            ))}
          </div>
        </div>

        {mode === 'trained' && (
          <div className="range-chips">
            {([7, 14, 30] as const).map((r) => (
              <button key={r} aria-pressed={range === r} className={'chip' + (range === r ? ' on' : '')} onClick={() => setRange(r)}>
                {`${r} days`}
              </button>
            ))}
          </div>
        )}

        <div
          className="flip body-spot"
          key={side}
          onTouchStart={(e) => (swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchEnd={(e) => {
            const s = swipe.current;
            swipe.current = null;
            if (!s) return;
            const dx = e.changedTouches[0].clientX - s.x;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - s.y)) flipSide();
          }}
        >
          <BodyMap
            cov={cov}
            target={target}
            side={side}
            colorOf={mode === 'recovery' ? (m) => REC[rec[m]].color : undefined}
            selected={selected}
            onSelect={open}
          />
        </div>

        <Legend
          items={
            mode === 'trained'
              ? [
                  [heatColor(0, 1), 'Not yet'],
                  [heatColor(1, 8), 'A little'],
                  [heatColor(2, 3), 'Getting there'],
                  [heatColor(1, 1), 'Goal hit'],
                ]
              : [
                  [REC.just.color, `${REC.just.label} (${count('just')})`],
                  [REC.recovering.color, `${REC.recovering.label} (${count('recovering')})`],
                  [REC.ready.color, `${REC.ready.label} (${count('ready')})`],
                ]
          }
        />
        {focus.length > 0 && (
          <div className="focus-row">
            <span className="muted small">{mode === 'trained' ? 'Needs work' : 'Ready to train'}</span>
            <div className="chips">
              {focus.map((m) => (
                <button key={m} className="chip focus-chip" onClick={() => open(m)}>
                  <i className="swatch" style={{ background: mode === 'trained' ? heatColor(cov[m], target) : REC.ready.color }} />
                  {cap(m)}
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="muted small center">Tap a muscle for details · swipe to turn around</p>
      </div>

      {GROUPS.map(([title, muscles]) => (
        <div className="card no-pad" key={title}>
          <h2 className="group-title">{title}</h2>
          {muscles.map((m) => {
            const color = mode === 'trained' ? heatColor(cov[m], target) : REC[rec[m]].color;
            return (
              <button className="muscle-row" key={m} onClick={() => open(m)}>
                <i className="swatch" style={{ background: color }} />
                <span className="muscle-row-name">{cap(m)}</span>
                {mode === 'trained' ? (
                  <>
                    <div className="bar">
                      <div style={{ transform: `scaleX(${Math.min(1, cov[m] / target)})`, background: color }} />
                    </div>
                    <span className="bar-val">
                      {cov[m] >= target ? <Check size={18} strokeWidth={3} aria-label="Goal hit" className="ok" /> : `${cov[m]}/${target}`}
                    </span>
                  </>
                ) : (
                  <span className="muscle-row-status">
                    {REC[rec[m]].label}
                    <span className="muted small block">{ago(last[m]) ?? 'Not trained yet'}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}

      {selected && <MuscleSheet muscle={selected} target={settings.weeklySetTarget} onClose={() => setSelected(null)} />}
    </div>
  );
}

function MuscleSheet({ muscle, target, onClose }: { muscle: MuscleGroup; target: number; onClose: () => void }) {
  const { logs, exercises, setActive, settings } = useStore();
  const last = lastTrained(logs, exercises)[muscle];
  const status = recovery(last);
  const weeks = weeklySets(logs, exercises, muscle);
  const last7 = coverage(logs, exercises, daysAgo(7))[muscle];
  const max = Math.max(target * 1.25, ...weeks); // headroom so the goal line isn't on the edge
  const done = topExercises(logs, exercises, muscle);
  const ideas = exercises.filter((e) => e.primary.includes(muscle)).slice(0, 3);

  return (
    <Sheet label={cap(muscle)} onClose={onClose}>
      {(close) => (<>
        <div className="row space">
          <h2 className="sheet-title">{cap(muscle)}</h2>
          <button className="ghost small" onClick={close} aria-label="Close"><X size={22} /></button>
        </div>

        <div className="sheet-stats">
          <div className="stat">
            <span className="muted small">Last 7 days</span>
            <strong>{last7} / {target} sets</strong>
          </div>
          <div className="stat">
            <span className="muted small">Last trained</span>
            <strong>{ago(last) ?? 'Never'}</strong>
          </div>
          <div className="stat">
            <span className="muted small">Status</span>
            <strong className="with-icon">
              <i className="swatch" style={{ background: REC[status].color }} /> {REC[status].label}
            </strong>
          </div>
        </div>

        <div>
          <p className="muted small">Sets per week</p>
          <div className="week-bars">
            {weeks.map((v, i) => (
              <div className="week-bar" key={i}>
                <span className="small">{v}</span>
                <div className="week-bar-track">
                  <div style={{ transform: `scaleY(${v / max})`, background: heatColor(v, target) }} />
                  <div className="goal-line" style={{ bottom: `${(target / max) * 100}%` }} />
                </div>
                <span className="muted small">{['3 wks ago', '2 wks ago', 'Last wk', 'This wk'][i]}</span>
              </div>
            ))}
          </div>
          <p className="muted small center">Dashed line = your goal of {target} sets</p>
        </div>

        <div>
          <p className="muted small">{done.length ? 'Your top exercises' : 'Good exercises to try'}</p>
          <ul className="plain">
            {done.length
              ? done.map(({ exercise, sets }) => (
                  <li key={exercise.id} className="row space">
                    <span>{exercise.name}</span>
                    <span className="muted">{sets} sets total</span>
                  </li>
                ))
              : ideas.map((e) => <li key={e.id}>{e.name}</li>)}
          </ul>
        </div>

        {status === 'just' && <p className="note">You trained this less than a day ago. It may need rest first.</p>}
        <button
          className={'go-button small-go' + (status === 'just' ? ' secondary' : '')}
          onClick={() => setActive(muscleWorkout(muscle, logs, exercises, weightStep(settings.unit)))}
        >
          Train {cap(muscle)} now <Play size={20} fill="currentColor" aria-hidden="true" />
        </button>
      </>)}
    </Sheet>
  );
}
