import { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import Sheet from './Sheet';
import Stepper from './Stepper';

/** Fix one set's weight and reps (or seconds). Delete is offered when `onDelete` is given. */
export default function SetEditSheet({
  title,
  weight,
  reps,
  unit,
  step,
  hold,
  onSave,
  onDelete,
  onClose,
}: {
  title: string;
  weight: number;
  reps: number;
  unit: string;
  step: number;
  hold?: boolean;
  onSave: (weight: number, reps: number) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [w, setW] = useState(weight);
  const [r, setR] = useState(reps);
  return (
    <Sheet label={title} onClose={onClose}>
      {(close) => (<>
        <h2 className="center">{title}</h2>
        <Stepper label={`Weight (${unit})`} value={w} step={step} onChange={setW} />
        <Stepper label={hold ? 'Seconds' : 'Reps'} value={r} step={1} onChange={setR} />
        <button className="big-primary full" onClick={() => { onSave(w, r); close(); }}>
          <Check size={20} strokeWidth={3} aria-hidden="true" /> Save
        </button>
        {onDelete && (
          <button className="danger ghost full" onClick={() => { onDelete(); close(); }}>
            <Trash2 size={18} aria-hidden="true" /> Delete set
          </button>
        )}
      </>)}
    </Sheet>
  );
}
