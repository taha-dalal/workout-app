import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

/** Big minus / value / plus control. The number can still be typed. */
export default function Stepper({
  label,
  value,
  step,
  min = 0,
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  min?: number;
  onChange: (v: number) => void;
}) {
  const set = (v: number) => onChange(Math.max(min, Math.round(v * 100) / 100));
  // while typing, show exactly what was typed; clamp to min only when done (else "60" with min 15 becomes "150")
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="stepper">
      <span className="stepper-label">{label}</span>
      <div className="stepper-row">
        <button aria-label={`Less ${label}`} onClick={() => set(value - step)}><Minus size={28} strokeWidth={3} /></button>
        <div className="stepper-value">
          <input
            type="number"
            inputMode="decimal"
            aria-label={label}
            value={draft ?? value}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              setDraft(e.target.value);
              const n = Number(e.target.value);
              if (e.target.value !== '' && Number.isFinite(n) && n >= min) onChange(Math.round(n * 100) / 100);
            }}
            onBlur={() => {
              if (draft !== null) set(Number(draft) || 0);
              setDraft(null);
            }}
          />
        </div>
        <button aria-label={`More ${label}`} onClick={() => set(value + step)}><Plus size={28} strokeWidth={3} /></button>
      </div>
    </div>
  );
}
