import { useState } from 'react';
import { Dumbbell, Search } from 'lucide-react';
import MoveDemo from '../components/MoveDemo';
import TutorialSheet from '../components/TutorialSheet';
import { TUTORIALS } from '../data/tutorials';
import { cap, useStore } from '../store';
import { MUSCLES, type MuscleGroup } from '../types';

/** Every gym exercise as a card. Tap one to see the spinnable demo and how-to. */
export default function Library() {
  const { exercises } = useStore();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | ''>('');
  const [open, setOpen] = useState<string | null>(null);

  const list = exercises.filter(
    (e) => e.name.toLowerCase().includes(q.toLowerCase()) && (!muscle || e.primary.includes(muscle)),
  );

  return (
    <div className="screen">
      <header>
        <h1>Exercises</h1>
        <p className="muted">{exercises.length} moves. Tap one to see how it's done.</p>
      </header>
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

      {list.length === 0 && <p className="muted center">No exercises match.</p>}
      <ul className="lib-grid">
        {list.map((e, i) => {
          const how = TUTORIALS[e.id];
          return (
            // stagger only the first screenful so long lists don't wait
            <li key={e.id} style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}>
              <button className="lib-card" onClick={() => setOpen(e.id)}>
                <span className="lib-thumb">
                  {how ? <MoveDemo move={how.move} equip={how.equip} label={e.name} thumb /> : <Dumbbell size={36} aria-hidden="true" />}
                </span>
                <span className="lib-name">{e.name}</span>
                <span className="muted small">{e.primary.map(cap).join(', ')}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {open && <TutorialSheet exerciseId={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
