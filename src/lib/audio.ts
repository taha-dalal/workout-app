/** One audio context for the whole app. Phones only let it make sound after a tap, so unlock it on the first one. */
let ctx: AudioContext | undefined;

export function audio(): AudioContext | undefined {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return undefined; // no Web Audio
  }
}

let primed = false;
if (typeof window !== 'undefined') addEventListener('pointerdown', () => {
  audio();
  // iPhones also need the first spoken word to come from a tap
  if (!primed && 'speechSynthesis' in window) {
    primed = true;
    const u = new SpeechSynthesisUtterance('');
    u.volume = 0;
    speechSynthesis.speak(u);
  }
});
