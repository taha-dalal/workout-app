/**
 * The coach's voice: recorded neural-voice clips (public/voice/<voice>/<slug>.mp3, made with the
 * open-source Kokoro model) so it sounds natural on every phone and works offline. Anything without a
 * clip falls back to the best voice the device has.
 */
import CLIPS from '../data/voiceClips.json';
import { audio } from './audio';

export const VOICES = [
  { id: 'af_heart', label: 'Female' },
  { id: 'am_michael', label: 'Male' },
] as const;
export type VoiceId = (typeof VOICES)[number]['id'];

export const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const HAS = new Set<string>(CLIPS);
export const hasClip = (text: string) => HAS.has(slug(text));

const buffers = new Map<string, Promise<AudioBuffer | null>>();
function load(voice: VoiceId, text: string) {
  const key = `${voice}/${slug(text)}`;
  let p = buffers.get(key);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}voice/${key}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((b) => audio()?.decodeAudioData(b) ?? null)
      .catch(() => null);
    buffers.set(key, p);
  }
  return p;
}

/** Fetch clips ahead of time so the first count isn't late. */
export const preload = (voice: VoiceId, lines: string[]) => lines.filter(hasClip).forEach((l) => load(voice, l));

/** Counts and milestones cut in; form tips wait their turn (and are dropped if stale). */
const urgent = (t: string) => /^\d+$/.test(t) || /go!|goal|more!|last one|halfway|seconds left/i.test(t);

type Item = { text: string; at: number };
let queue: Item[] = [];
let playing: { stop: () => void } | null = null;

export function speak(lines: string[], voice: VoiceId) {
  if (!lines.length) return;
  const now = performance.now();
  if (urgent(lines[0])) {
    playing?.stop();
    playing = null;
    queue = [];
  } else {
    queue = queue.filter((q) => urgent(q.text)); // a newer tip replaces an older one
  }
  queue.push(...lines.map((text) => ({ text, at: now })));
  if (!playing) next(voice);
}

export function hush() {
  queue = [];
  playing?.stop();
  playing = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

function next(voice: VoiceId) {
  let item: Item | undefined;
  while ((item = queue.shift()) && !urgent(item.text) && performance.now() - item.at > 2500); // skip stale tips
  if (!item) return;
  const text = item.text;
  let cancelled = false;
  const token = { stop: () => void (cancelled = true) };
  playing = token;
  const finish = () => {
    if (playing === token) {
      playing = null;
      next(voice);
    }
  };
  (hasClip(text) ? load(voice, text) : Promise.resolve(null)).then((buf) => {
    if (cancelled) return;
    const ctx = audio();
    if (buf && ctx) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.onended = finish;
      token.stop = () => {
        cancelled = true;
        src.onended = null;
        try { src.stop(); } catch { /* already ended */ }
      };
      src.start();
    } else systemSay(text, token, finish);
  });
}

function systemSay(text: string, token: { stop: () => void }, done: () => void) {
  if (!('speechSynthesis' in window)) return done();
  const u = new SpeechSynthesisUtterance(text);
  const v = bestSystemVoice();
  if (v) u.voice = v;
  u.rate = 1.05;
  u.onend = u.onerror = done;
  token.stop = () => {
    u.onend = u.onerror = null;
    speechSynthesis.cancel();
  };
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

/** Natural/neural voices first (Edge, Chrome, iPhone "Enhanced"), then any English one. */
export function bestSystemVoice(): SpeechSynthesisVoice | undefined {
  const score = (v: SpeechSynthesisVoice) =>
    (/natural|neural|online/i.test(v.name) ? 6 : 0) +
    (/premium|enhanced/i.test(v.name) ? 5 : 0) +
    (/google|samantha|siri|aria|jenny/i.test(v.name) ? 3 : 0) +
    (/en-us/i.test(v.lang) ? 1 : 0);
  return speechSynthesis
    .getVoices()
    .filter((v) => /^en/i.test(v.lang))
    .sort((a, b) => score(b) - score(a))[0];
}
