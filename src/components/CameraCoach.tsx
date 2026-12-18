import { useEffect, useRef, useState } from 'react';
import { Check, Eye, EyeOff, Volume2, VolumeX, X } from 'lucide-react';
import { useBackClose, useWakeLock } from '../lib/mobile';
import { useStored } from '../storage';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { PARTS, PHONE_TIP, type Lm, type Track } from '../lib/formCheck';
import { linesFor, makeSmoother, newCoach, PHRASES, step, type CoachView } from '../lib/coach';
import { hush, preload, speak, VOICES, type VoiceId } from '../lib/voice';

// shortcut: the pose model loads from Google's CDN on first use (needs internet once); self-host in public/ to work offline.
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm';
const MODEL = (size: 'full' | 'lite') =>
  `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${size}/float16/1/pose_landmarker_${size}.task`;
const BONES: [number, number][] = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
const COLOR = { good: '#22c55e', bad: '#f97316', none: '#94a3b8' };

/**
 * Watches you through the camera: finds you, counts you in, counts reps (or seconds of a good hold),
 * shows exactly what it tracks, and talks you through it. Video never leaves the phone.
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
  onUse: (n: number, score: number | null) => void;
  onClose: () => void;
}) {
  useBackClose(onClose);
  useWakeLock();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [view, setView] = useState<CoachView>(() => newCoach(track, goal).view);
  const [sound, setSound] = useStored('coachSound', true);
  const [voice, setVoice] = useStored<VoiceId>('coachVoice', 'af_heart');
  const [skeleton, setSkeleton] = useStored('coachSkeleton', true);
  const prefs = useRef({ sound, voice, skeleton });
  prefs.current = { sound, voice, skeleton };

  useEffect(() => preload(voice, linesFor(track, goal)), [voice, track, goal]);
  useEffect(() => void (sound || hush()), [sound]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let lm: PoseLandmarker | null = null;
    let stopped = false;
    let coach = newCoach(track, goal);
    const smoother = makeSmoother();
    const v = video.current!;
    const say = (lines: string[]) => prefs.current.sound && speak(lines, prefs.current.voice);

    // dev only: drive the screen with simulated landmarks (scripts screenshot it); stripped from builds
    const sim = import.meta.env.DEV ? (window as { __coachSim?: (t: number) => Lm[] | undefined }).__coachSim : undefined;
    if (sim) {
      setStatus('ready');
      const loop = () => {
        if (stopped) return;
        const now = performance.now();
        const lms = smoother(sim(now), now);
        const r = step(coach, lms, now, 4 / 3);
        coach = r.c;
        say(r.say);
        setView(coach.view);
        draw(canvas.current!, v, prefs.current.skeleton ? lms : undefined, coach.view, track);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      return () => {
        stopped = true;
        hush();
      };
    }

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } }, audio: false });
        if (stopped) return stream.getTracks().forEach((t) => t.stop()); // closed while starting
        v.srcObject = stream;
        await v.play();
        const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
        const files = await FilesetResolver.forVisionTasks(WASM);
        // most accurate model the phone can run: full on the GPU, else on the CPU, else the lite one
        for (const [size, delegate] of [['full', 'GPU'], ['full', 'CPU'], ['lite', 'CPU']] as const) {
          try {
            lm = await PoseLandmarker.createFromOptions(files, {
              baseOptions: { modelAssetPath: MODEL(size), delegate },
              runningMode: 'VIDEO',
              numPoses: 1,
              minPoseDetectionConfidence: 0.6,
              minTrackingConfidence: 0.6,
            });
            break;
          } catch (e) {
            if (size === 'lite') throw e;
          }
        }
        if (stopped) return lm!.close();
        setStatus('ready');
        say([PHRASES.whole]);
        let lastTs = 0;
        const onFrame = () => {
          if (stopped) return;
          const now = performance.now();
          if (v.readyState >= 2 && now > lastTs) {
            lastTs = now;
            const raw = lm!.detectForVideo(v, now).landmarks[0] as Lm[] | undefined;
            const lms = smoother(raw, now);
            const r = step(coach, lms, now, v.videoWidth / v.videoHeight || 4 / 3);
            coach = r.c;
            say(r.say);
            setView(coach.view);
            draw(canvas.current!, v, prefs.current.skeleton ? lms : undefined, coach.view, track);
          }
          next();
        };
        // one detection per new camera frame where the browser supports it
        const next = () => ('requestVideoFrameCallback' in v ? v.requestVideoFrameCallback(onFrame) : requestAnimationFrame(onFrame));
        next();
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

    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
      lm?.close();
      hush();
    };
  }, [track, goal]);

  const hold = track.kind === 'hold';
  const unit = hold ? 'seconds' : 'reps';
  const pill =
    status !== 'ready' ? 'Starting camera'
      : view.phase === 'find' ? 'Looking for you'
        : view.phase === 'countdown' ? 'Get ready'
          : view.phase === 'paused' ? 'Paused'
            : 'Tracking';
  const short = view.attempts.filter((a) => a === 'short').length;

  return (
    <div className="camera-coach" role="dialog" aria-modal="true" aria-label={`Camera coach: ${name}`}>
      <div className="camera-stage">
        <video ref={video} playsInline muted />
        <canvas ref={canvas} aria-hidden="true" />

        <div className="coach-top">
          <span className={'coach-pill ' + (status === 'ready' ? view.phase : 'find')} role="status">
            <i aria-hidden="true" /> {pill}
          </span>
          <div className={'camera-count' + (view.goalHit ? ' hit' : '')} aria-live="polite">
            <strong key={view.count}>{view.count}</strong>
            <span>{unit}{goal ? ` · goal ${goal}` : ''}</span>
          </div>
        </div>

        {!hold && view.phase === 'go' && (
          <div className="depth-meter" aria-hidden="true">
            <span className="depth-label">{view.angle !== null ? `${Math.round(view.angle)}°` : '–'}</span>
            <div className="depth-track">
              <div className={'depth-fill' + (view.depth >= 1 ? ' full' : '')} style={{ transform: `scaleY(${view.depth})` }} />
            </div>
            <span className="depth-label">Depth</span>
          </div>
        )}

        {view.attempts.length > 0 && (
          <div className="attempts" role="img" aria-label={`${view.count} good reps${short ? `, ${short} too shallow` : ''}`}>
            {view.attempts.slice(-20).map((a, i) => <i key={i} className={a} />)}
          </div>
        )}

        {view.countdown !== null && <div className="count-in" key={view.countdown}>{view.countdown}</div>}
        {status === 'loading' && <p className="camera-msg">Starting camera…</p>}
        {status === 'error' && <p className="camera-msg" role="alert">{error}</p>}
        <p className={'camera-cue' + (view.cue && status === 'ready' ? ' show' : '')} aria-live="assertive">{view.cue ?? ''}</p>
      </div>

      <div className="camera-bar">
        {view.phase === 'find' ? (
          <p className="muted small center">{PHONE_TIP} It starts by itself when it sees you.</p>
        ) : view.score !== null || short > 0 ? (
          <p className="small center score-line">
            {view.score !== null && (
              <span className={'form-score ' + (view.score >= 80 ? 'good' : 'low')}>Form <strong>{view.score}</strong></span>
            )}
            {view.scoreTip && <span className="warn-text"> · {view.scoreTip}</span>}
            {short > 0 && <> · <span className="ok-text">{view.count} good</span> · <span className="warn-text">{short} too shallow</span></>}
          </p>
        ) : null}
        <div className="row coach-controls">
          <button className="icon-button" onClick={onClose} aria-label="Close camera"><X size={22} /></button>
          <button className="icon-button" onClick={() => setSound((s) => !s)} aria-label={sound ? 'Mute voice' : 'Turn voice on'} aria-pressed={sound}>
            {sound ? <Volume2 size={22} /> : <VolumeX size={22} />}
          </button>
          <button className="icon-button" onClick={() => setSkeleton((s) => !s)} aria-label={skeleton ? 'Hide tracking lines' : 'Show tracking lines'} aria-pressed={skeleton}>
            {skeleton ? <Eye size={22} /> : <EyeOff size={22} />}
          </button>
          <div className="segmented mini voice-pick" role="group" aria-label="Coach voice">
            {VOICES.map((x) => (
              <button
                key={x.id}
                aria-pressed={voice === x.id}
                className={voice === x.id ? 'on' : ''}
                onClick={() => {
                  setVoice(x.id);
                  setSound(true);
                  speak([PHRASES.go], x.id); // let them hear it
                }}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>
        <button className="big-primary full" disabled={view.count === 0} onClick={() => onUse(view.count, view.score)}>
          <Check size={20} strokeWidth={3} aria-hidden="true" /> Use {view.count} {unit}
        </button>
      </div>
    </div>
  );
}

/**
 * What the coach sees, drawn over the (mirrored) video: the skeleton coloured by form,
 * the far side dimmed, and the measured joint with its live angle.
 */
function draw(c: HTMLCanvasElement, v: HTMLVideoElement, lms: Lm[] | undefined, view: CoachView, track: Track) {
  const w = v.videoWidth || 640;
  const h = v.videoHeight || 480;
  if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h });
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, w, h);
  if (!lms) return;
  const s = Math.max(w, h) / 640; // line widths scale with the video
  const P = (i: number) => ({ x: lms[i].x * w, y: lms[i].y * h, ok: (lms[i].visibility ?? 0) > 0.4 });
  // MediaPipe: odd indices are the body's left side; side 0 = left
  const isNear = (i: number) => view.side === null || (i % 2 === 1) === (view.side === 0);
  const col = COLOR[view.state];

  g.lineCap = 'round';
  // far side first and dim, so the side being measured reads on top
  for (const nearPass of [false, true]) {
    for (const [a, b] of BONES) {
      const p = P(a);
      const q = P(b);
      if (!p.ok || !q.ok) continue;
      const near = isNear(a) && isNear(b);
      const across = a + 1 === b && a % 2 === 1; // shoulder line, hip line
      if ((near || across) !== nearPass) continue;
      g.globalAlpha = near || across ? 1 : 0.4;
      g.strokeStyle = col;
      g.shadowColor = col;
      g.shadowBlur = near ? 14 * s : 0;
      g.lineWidth = (near ? 7 : 5) * s;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(q.x, q.y);
      g.stroke();
    }
  }
  g.shadowBlur = 0;
  g.globalAlpha = 1;
  for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
    const p = P(i);
    if (!p.ok) continue;
    g.fillStyle = '#0b1120';
    g.beginPath();
    g.arc(p.x, p.y, 7 * s, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = isNear(i) ? '#fff' : '#ffffff80';
    g.beginPath();
    g.arc(p.x, p.y, 4.5 * s, 0, Math.PI * 2);
    g.fill();
  }
  const nose = P(0);
  if (nose.ok) {
    g.strokeStyle = col;
    g.lineWidth = 4 * s;
    g.beginPath();
    g.arc(nose.x, nose.y, 22 * s, 0, Math.PI * 2);
    g.stroke();
  }

  // the joint being measured: a wedge that turns green once deep enough, plus its live angle
  if (track.kind !== 'reps' || view.angle === null || view.side === null) return;
  const [A, B, C] = track.angle.map((p) => P(PARTS[p][view.side!]));
  if (!A.ok || !B.ok || !C.ok) return;
  const a1 = Math.atan2(A.y - B.y, A.x - B.x);
  let d = Math.atan2(C.y - B.y, C.x - B.x) - a1;
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  const r = 44 * s;
  const wc = view.depth >= 1 ? COLOR.good : '#fbbf24';
  g.fillStyle = wc + '55';
  g.strokeStyle = wc;
  g.lineWidth = 4 * s;
  g.beginPath();
  g.moveTo(B.x, B.y);
  g.arc(B.x, B.y, r, a1, a1 + d, d < 0);
  g.closePath();
  g.fill();
  g.beginPath();
  g.arc(B.x, B.y, r, a1, a1 + d, d < 0);
  g.stroke();
  // label just beyond the wedge; the canvas is mirrored on screen, so un-mirror the text
  const mid = a1 + d / 2;
  const lx = B.x + Math.cos(mid) * (r + 30 * s);
  const ly = B.y + Math.sin(mid) * (r + 30 * s);
  const label = `${Math.round(view.angle)}°`;
  g.save();
  g.translate(lx, ly);
  g.scale(-1, 1);
  g.font = `800 ${28 * s}px "Barlow Condensed", system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 7 * s;
  g.strokeStyle = '#0b1120';
  g.strokeText(label, 0, 0);
  g.fillStyle = '#fff';
  g.fillText(label, 0, 0);
  g.restore();
}
