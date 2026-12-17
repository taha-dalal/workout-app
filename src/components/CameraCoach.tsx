import { useEffect, useRef, useState } from 'react';
import { Check, Volume2, VolumeX, X } from 'lucide-react';
import { useBackClose } from '../lib/mobile';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { countStep, formCue, newCounter, PARTS, PHONE_TIP, trackParts, triAngle, visibleSide, type Lm, type Track } from '../lib/formCheck';

// shortcut: the pose model loads from Google's CDN on first use (needs internet once); self-host in public/ to work offline.
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const BONES: [number, number][] = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

function say(text: string, on: boolean) {
  if (!on || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel(); // say the newest thing, don't queue up
  speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

/**
 * Watches you through the camera: counts reps (or seconds of a good hold),
 * draws your skeleton and calls out form fixes. Video never leaves the phone.
 */
export default function CameraCoach({
  track,
  name,
  goal,
  onUse,
  onClose,
}: {
  track: Track;
  name: string;
  goal: number;
  onUse: (n: number) => void;
  onClose: () => void;
}) {
  useBackClose(onClose);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [count, setCount] = useState(0);
  const [cue, setCue] = useState<string | null>(null);
  const [sound, setSound] = useState(true);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  useEffect(() => {
    let stream: MediaStream | null = null;
    let lm: PoseLandmarker | null = null;
    let raf = 0;
    let stopped = false;
    let counter = newCounter();
    let smooth: number | null = null;
    let held = 0; // ms of good hold
    let lastT = 0;
    let lastCue = { text: '', at: 0 };
    const cueOut = (text: string | null, now: number) => {
      setCue(text);
      // don't nag: repeat the same cue at most every 4 s
      if (text && (text !== lastCue.text || now - lastCue.at > 4000)) {
        say(text, soundRef.current);
        lastCue = { text, at: now };
      }
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false });
        if (stopped) return stream.getTracks().forEach((t) => t.stop()); // closed while starting
        const v = video.current!;
        v.srcObject = stream;
        await v.play();
        const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
        const files = await FilesetResolver.forVisionTasks(WASM);
        lm = await PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numPoses: 1,
        });
        if (stopped) return lm.close();
        setStatus('ready');
        say(track.kind === 'hold' ? 'Ready. Get into position.' : 'Ready. Start when you like.', soundRef.current);
        const loop = () => {
          if (stopped) return;
          const now = performance.now();
          if (v.readyState >= 2) frame(lm!.detectForVideo(v, now).landmarks[0], now);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      } catch (e) {
        if (stopped) return;
        const n = (e as Error).name;
        setError(
          n === 'NotAllowedError'
            ? 'Camera permission was blocked. Allow the camera for this site in your browser settings.'
            : n === 'NotFoundError'
              ? 'No camera found on this device.'
              : !window.isSecureContext
                ? 'The camera only works over https (or on localhost).'
                : 'Could not start the camera coach. Check your internet connection and try again.',
        );
        setStatus('error');
      }
    })();

    function frame(lms: Lm[] | undefined, now: number) {
      const v = video.current!;
      const c = canvas.current!;
      const aspect = v.videoWidth / v.videoHeight || 4 / 3;
      const dt = lastT ? now - lastT : 0;
      lastT = now;
      const side = lms ? visibleSide(lms, trackParts(track)) : null;
      const bad = side === null ? null : formCue(lms!, track.form, side, aspect);
      draw(c, v, lms, side === null ? 'none' : bad ? 'bad' : 'good');
      if (side === null) return cueOut('Step back so your whole body is in view', now);

      if (track.kind === 'hold') {
        if (!bad) {
          const before = Math.floor(held / 1000);
          held += dt;
          const s = Math.floor(held / 1000);
          if (s !== before) {
            setCount(s);
            if (s % 5 === 0 || s === goal) say(String(s), soundRef.current);
          }
        }
        return cueOut(bad, now);
      }

      // not in position yet (e.g. still standing): nothing counts
      const pos = formCue(lms!, [track.pos], side, aspect);
      if (pos) return cueOut(pos, now);
      const a = triAngle(lms!, track.angle, side, aspect);
      smooth = smooth === null ? a : smooth * 0.5 + a * 0.5; // calm the jitter
      const r = countStep(counter, track, smooth);
      counter = r.c;
      if (r.event === 'rep') {
        setCount(counter.reps);
        say(String(counter.reps), soundRef.current);
        lastCue = { text: String(counter.reps), at: now };
      }
      cueOut(r.event === 'short' ? track.short : bad, now);
    }

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      lm?.close();
      if ('speechSynthesis' in window) speechSynthesis.cancel();
    };
  }, [track, goal]);

  const unit = track.kind === 'hold' ? 'seconds' : 'reps';
  return (
    <div className="camera-coach" role="dialog" aria-modal="true" aria-label={`Camera coach: ${name}`}>
      <div className="camera-stage">
        <video ref={video} playsInline muted />
        <canvas ref={canvas} aria-hidden="true" />
        {status === 'loading' && <p className="camera-msg">Starting camera…</p>}
        {status === 'error' && <p className="camera-msg" role="alert">{error}</p>}
        <div className="camera-count" aria-live="polite">
          <strong>{count}</strong>
          <span>{unit}{goal ? ` · goal ${goal}` : ''}</span>
        </div>
        <p className={'camera-cue' + (cue ? ' show' : '')} aria-live="assertive">{cue ?? ''}</p>
      </div>
      <div className="camera-bar">
        <p className="muted small center">{PHONE_TIP}</p>
        <div className="row">
          <button className="icon-button" onClick={onClose} aria-label="Close camera"><X size={22} /></button>
          <button
            className="icon-button"
            onClick={() => setSound((s) => !s)}
            aria-label={sound ? 'Mute voice' : 'Turn voice on'}
            aria-pressed={sound}
          >
            {sound ? <Volume2 size={22} /> : <VolumeX size={22} />}
          </button>
          <button className="big-primary full" disabled={count === 0} onClick={() => onUse(count)}>
            <Check size={20} strokeWidth={3} aria-hidden="true" /> Use {count} {unit}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Skeleton over the video: green when form is good, orange when there's a fix to make. */
function draw(c: HTMLCanvasElement, v: HTMLVideoElement, lms: Lm[] | undefined, state: 'good' | 'bad' | 'none') {
  const w = (c.width = v.videoWidth || 640);
  const h = (c.height = v.videoHeight || 480);
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, w, h);
  if (!lms) return;
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.strokeStyle = state === 'good' ? '#22c55e' : state === 'bad' ? '#f97316' : '#94a3b8';
  for (const [a, b] of BONES) {
    const p = lms[a];
    const q = lms[b];
    if ((p.visibility ?? 0) < 0.4 || (q.visibility ?? 0) < 0.4) continue;
    g.beginPath();
    g.moveTo(p.x * w, p.y * h);
    g.lineTo(q.x * w, q.y * h);
    g.stroke();
  }
  g.fillStyle = '#fff';
  for (const i of Object.values(PARTS).flat()) {
    const p = lms[i];
    if ((p.visibility ?? 0) < 0.4) continue;
    g.beginPath();
    g.arc(p.x * w, p.y * h, 5, 0, Math.PI * 2);
    g.fill();
  }
}
