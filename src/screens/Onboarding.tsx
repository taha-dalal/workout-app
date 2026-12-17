import { useState } from 'react';
import { ArrowLeft, Dumbbell, Scale } from 'lucide-react';
import HeroIcon from '../components/HeroIcon';
import { useStore } from '../store';
import { buildPreset, PRESET_INFO } from '../data/presets';
import { uid } from '../storage';

/** First-run screen: one question, then the app builds the whole plan. */
export default function Onboarding({ onDone }: { onDone: (custom: boolean) => void }) {
  const { setRoutine, setSettings, settings } = useStore();
  const [days, setDays] = useState<number | null>(null);

  if (days === null)
    return (
      <div className="screen onboarding">
        <div className="hero">
          <HeroIcon icon={Dumbbell} />
          <h1>Let's get you started</h1>
          <p className="muted">How many days a week do you want to work out?</p>
        </div>
        <div className="big-choices">
          {[2, 3, 4, 5, 6].map((d) => (
            <button key={d} className="big-choice" onClick={() => setDays(d)}>
              <span className="big-num">{d}</span>
              <span>
                <strong>{d} days a week</strong>
                <span className="muted small block">{PRESET_INFO[d]}</span>
              </span>
            </button>
          ))}
        </div>
        <button
          className="ghost full"
          onClick={() => {
            setRoutine(() => [
              { id: uid(), name: 'My Workout', weekdays: [], exerciseIds: [], targetSets: 3, targetReps: 10 },
            ]);
            onDone(true);
          }}
        >
          I'd rather build my own plan
        </button>
      </div>
    );

  return (
    <div className="screen onboarding">
      <div className="hero">
        <HeroIcon icon={Scale} />
        <h1>Pounds or kilos?</h1>
        <p className="muted">For the weights you lift.</p>
      </div>
      <div className="big-choices two">
        {(['lb', 'kg'] as const).map((u) => (
          <button
            key={u}
            className={'big-choice center' + (settings.unit === u ? ' selected' : '')}
            onClick={() => {
              setSettings((s) => ({ ...s, unit: u }));
              setRoutine(() => buildPreset(days));
              onDone(false);
            }}
          >
            <span className="big-num">{u}</span>
            <span>{u === 'lb' ? 'Pounds' : 'Kilograms'}</span>
          </button>
        ))}
      </div>
      <button className="ghost full" onClick={() => setDays(null)}><ArrowLeft size={18} aria-hidden="true" /> Back</button>
    </div>
  );
}
