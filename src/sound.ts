import type { Cue } from './workout/cues';

let context: AudioContext | null = null;

/** Call from a click or key handler: browsers block audio without a user gesture. */
export function unlockAudio(): void {
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') void context.resume().catch(() => {});
  } catch {
    // No Web Audio: the workout runs silently.
  }
}

// [frequency in Hz, start in s, length in s]
const TONES: Record<Cue, [number, number, number][]> = {
  beep: [[880, 0, 0.12]],
  exercise: [[1320, 0, 0.45]],
  rest: [
    [660, 0, 0.2],
    [440, 0.22, 0.35],
  ],
  finish: [
    [660, 0, 0.18],
    [880, 0.2, 0.18],
    [1320, 0.4, 0.6],
  ],
};

export function play(cue: Cue): void {
  if (!context || context.state !== 'running') return;
  for (const [frequency, offset, length] of TONES[cue]) {
    const start = context.currentTime + offset;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    // Short ramps avoid clicks.
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.5, start + 0.01);
    gain.gain.setValueAtTime(0.5, start + length - 0.03);
    gain.gain.linearRampToValueAtTime(0, start + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
  }
}
