import Sheet from "./Sheet";
import { useState } from 'react';
import { CirclePlay, Plus, Search } from 'lucide-react';
import TutorialSheet from './TutorialSheet';
import { cap, useStore } from '../store';
import { uid } from '../storage';
import { MUSCLES, type MuscleGroup } from '../types';

/** Pick an exercise: tap a muscle, then tap an exercise. Can also create one. */
export default function ExercisePicker({
  onPick,
  onClose,
  exclude = [],
  initialMuscle = '',
}: {
  onPick: (id: string) => void;
  onClose: () => void;
  exclude?: string[];
  initialMuscle?: MuscleGroup | '';
}) {
  const { exercises, setCustomExercises } = useStore();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | ''>(initialMuscle);
  const [creating, setCreating] = useState(false);
  const [how, setHow] = useState<string | null>(null);

  const list = exercises.filter(
    (e) =>
      !exclude.includes(e.id) &&
      e.name.toLowerCase().includes(q.toLowerCase()) &&
      (!muscle || e.primary.includes(muscle)),
  );

  return (
    <>
    <Sheet className="tall" label={creating ? "New exercise" : "Pick an exercise"} onClose={onClose}>
      {(close) => (<>
        <div className="row space">
          <h2>{creating ? 'New exercise' : 'Pick an exercise'}</h2>
          <button onClick={close}>Close</button>
        </div>

        {creating ? (
          <CreateExercise
            initialName={q}
            onCancel={() => setCreating(false)}
            onSave={(name, primary) => {
              const id = 'custom-' + uid();
              setCustomExercises((x) => [...x, { id, name, primary, secondary: [] }]);
              onPick(id);
            }}
          />
        ) : (
          <>
            <label className="search-field">
              <Search size={20} aria-hidden="true" />
              <input placeholder="Search exercises" aria-label="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <div className="chips scroll">
              <button aria-pressed={muscle === ''} className={'chip' + (muscle === '' ? ' on' : '')} onClick={() => setMuscle('')}>All</button>
              {MUSCLES.map((m) => (
                <button key={m} aria-pressed={muscle === m} className={'chip' + (muscle === m ? ' on' : '')} onClick={() => setMuscle(m)}>
                  {cap(m)}
                </button>
              ))}
            </div>
            <ul className="pick-list">
              {list.map((e) => (
                <li key={e.id} className="pick-row">
                  <button onClick={() => onPick(e.id)}>
                    <strong>{e.name}</strong>
                    <span className="muted small">{e.primary.map(cap).join(', ')}</span>
                  </button>
                  <button className="info-button" onClick={() => setHow(e.id)} aria-label={`How to do ${e.name}`}>
                    <CirclePlay size={22} />
                  </button>
                </li>
              ))}
              <li>
                <button className="create-row" onClick={() => setCreating(true)}>
                  <strong className="with-icon"><Plus size={20} aria-hidden="true" /> Can't find it? Make your own</strong>
                </button>
              </li>
            </ul>
          </>
        )}
      </>)}
    </Sheet>
    {how && <TutorialSheet exerciseId={how} onClose={() => setHow(null)} />}
    </>
  );
}

function CreateExercise({
  initialName,
  onSave,
  onCancel,
}: {
  initialName: string;
  onSave: (name: string, primary: MuscleGroup[]) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [primary, setPrimary] = useState<MuscleGroup[]>([]);
  return (
    <>
      <input autoFocus aria-label="Exercise name" placeholder="Exercise name" value={name} onChange={(e) => setName(e.target.value)} />
      <p className="muted">What muscles does it work? Tap all that apply.</p>
      <div className="chips">
        {MUSCLES.map((m) => (
          <button
            key={m}
            aria-pressed={primary.includes(m)} className={'chip' + (primary.includes(m) ? ' on' : '')}
            onClick={() => setPrimary(primary.includes(m) ? primary.filter((x) => x !== m) : [...primary, m])}
          >
            {cap(m)}
          </button>
        ))}
      </div>
      <div className="row">
        <button className="full" onClick={onCancel}>Back</button>
        <button
          className="primary full"
          disabled={!name.trim() || primary.length === 0}
          onClick={() => onSave(name.trim(), primary)}
        >
          Save
        </button>
      </div>
    </>
  );
}
