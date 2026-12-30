import { describe, expect, it } from 'vitest';
import { cuesFor } from './cues';
import { createWorkout, workoutReducer } from './reducer';

describe('sound cues', () => {
  it('plays each cue once over a whole workout', () => {
    let state = createWorkout({ count: 2, exerciseSec: 5, restSec: 5 }, 0);
    const played = new Map<string, string>();
    for (let now = 0; now <= 21_000; now += 200) {
      state = workoutReducer(state, { type: 'tick', now });
      for (const { key, cue } of cuesFor(state, now)) played.set(key, cue);
    }
    const beeps = ['beep', 'beep', 'beep'];
    expect([...played.values()]).toEqual([
      ...beeps,
      'exercise',
      ...beeps,
      'rest',
      ...beeps,
      'exercise',
      ...beeps,
      'finish',
    ]);
  });

  it('is silent while paused', () => {
    const state = workoutReducer(createWorkout({ count: 1, exerciseSec: 5, restSec: 0 }, 0), {
      type: 'pause',
      now: 3_000,
    });
    expect(cuesFor(state, 3_000)).toEqual([]);
  });
});
