import { remainingMs, type WorkoutState } from './reducer';

export type Cue = 'beep' | 'exercise' | 'rest' | 'finish';

/** Cues due in this state. Each has a key, so the caller can play it only once. */
export function cuesFor(state: WorkoutState, now: number): { key: string; cue: Cue }[] {
  const { phase, seq } = state;
  if (phase === 'finished') return [{ key: `${seq}:finish`, cue: 'finish' }];
  if (state.status === 'paused') return [];

  const cues: { key: string; cue: Cue }[] = [];
  if (phase !== 'prepare') cues.push({ key: `${seq}:start`, cue: phase });
  const second = Math.ceil(remainingMs(state, now) / 1000);
  if (second >= 1 && second <= 3) cues.push({ key: `${seq}:${second}`, cue: 'beep' });
  return cues;
}
