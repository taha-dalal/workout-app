import { useEffect, useRef, useState } from 'react';
import { Play, Plus, Trophy, Undo2 } from 'lucide-react';
import { audio } from '../lib/audio';

function beep() {
  try {
    const c = audio();
    if (!c) return;
    [0, 0.25].forEach((t) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.3, c.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + t + 0.2);
      osc.connect(gain).connect(c.destination);
      osc.start(c.currentTime + t);
      osc.stop(c.currentTime + t + 0.2);
    });
  } catch {
    /* audio not available */
  }
  navigator.vibrate?.([200, 100, 200]);
}

/** Full-screen rest countdown. Closes itself (with a beep) when time is up. */
export default function RestOverlay({
  seconds,
  next,
  pr,
  onClose,
  onUndo,
}: {
  seconds: number;
  next: string;
  pr: boolean;
  onClose: () => void;
  onUndo?: () => void;
}) {
  const [endsAt, setEndsAt] = useState(() => Date.now() + seconds * 1000);
  const [total, setTotal] = useState(seconds);
  const [now, setNow] = useState(Date.now());
  const closed = useRef(false);
  const [closing, setClosing] = useState(false);
  // time ran out while the phone was locked or the app hidden: stay open and show how long ago
  const [over, setOver] = useState(false);
  // fade out, then unmount (instant with reduced motion)
  const close = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(onClose, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 160);
  };

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, []);

  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  useEffect(() => {
    if (left === 0 && !closed.current) {
      closed.current = true;
      if (now - endsAt > 2000) setOver(true);
      else {
        beep();
        close();
      }
    }
  });

  const r = 88;
  const circ = 2 * Math.PI * r;
  const frac = Math.max(0, (endsAt - now) / 1000 / total);

  return (
    <div className={"rest-overlay" + (closing ? " closing" : "")}>
      {pr && <div className="pr-banner" role="status"><Trophy size={20} aria-hidden="true" /> New personal record!</div>}
      <p className="eyebrow">{over ? 'Rest is over' : 'Rest'}</p>
      {over ? (
        <p className="ring-time over" role="status">
          over by {Math.floor((now - endsAt) / 60000)}:{String(Math.floor((now - endsAt) / 1000) % 60).padStart(2, '0')}
        </p>
      ) : (
      <div className={"ring" + (left <= 5 ? " ending" : "")}>
        <svg viewBox="0 0 200 200">
          <circle cx={100} cy={100} r={r} style={{ stroke: 'var(--tint)' }} strokeWidth={12} fill="none" />
          <circle
            cx={100}
            cy={100}
            r={r}
            className="ring-progress"
            stroke="var(--accent)"
            strokeWidth={12}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - frac)}
            transform="rotate(-90 100 100)"
          />
        </svg>
        <span className="ring-time">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </span>
      </div>
      )}
      <p className="muted">Up next</p>
      <p className="next-up">{next}</p>
      <div className="row">
        {!over && <button
          className="big-secondary"
          onClick={() => {
            setEndsAt((e) => e + 15000);
            setTotal((t) => t + 15);
          }}
        >
          <Plus size={18} aria-hidden="true" /> 15 sec
        </button>}
        <button className="big-primary" onClick={close}>
          {over ? 'Go' : 'Skip rest'} <Play size={18} fill="currentColor" aria-hidden="true" />
        </button>
      </div>
      {onUndo && (
        <button className="ghost small" onClick={onUndo}>
          <Undo2 size={16} aria-hidden="true" /> Undo set
        </button>
      )}
    </div>
  );
}
