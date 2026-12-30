import { describe, expect, it } from 'vitest';
import {
  createWorkout,
  remainingMs,
  workoutReducer,
  type WorkoutAction,
  type WorkoutState,
} from './reducer';

const T0 = 1_000_000;

const start = (count = 3, restSec = 20, exerciseSec = 30) =>
  createWorkout({ count, exerciseSec, restSec }, T0);

const act = (state: WorkoutState, type: WorkoutAction['type'], now: number) =>
  workoutReducer(state, { type, now });

const label = (s: WorkoutState) => (s.phase === 'finished' ? s.phase : `${s.phase} ${s.index}`);

/** Ticks every 200 ms (offset from phase ends) and records each phase and when it was entered. */
function run(state: WorkoutState) {
  const seen = [label(state)];
  let now = T0;
  while (state.phase !== 'finished' && now < T0 + 3_600_000) {
    now += 199;
    const next = act(state, 'tick', now);
    if (next.seq !== state.seq) seen.push(label(next));
    state = next;
  }
  return { seen, state };
}

/** A state inside the requested phase, reached with Next presses at time `now`. */
function at(presses: number, now: number, state = start()): WorkoutState {
  for (let i = 0; i < presses; i += 1) state = act(state, 'next', now);
  return state;
}

const PREPARE = 0;
const EXERCISE_0 = 1;
const REST_0 = 2;
const EXERCISE_1 = 3;
const EXERCISE_2 = 5;

describe('phase sequence', () => {
  it('runs one exercise without rest', () => {
    const { seen, state } = run(start(1));
    expect(seen).toEqual(['prepare 0', 'exercise 0', 'finished']);
    expect(state.finishedAt).toBe(T0 + 35_000);
  });

  it('runs three exercises with rest between them', () => {
    const { seen, state } = run(start(3));
    expect(seen).toEqual([
      'prepare 0',
      'exercise 0',
      'rest 0',
      'exercise 1',
      'rest 1',
      'exercise 2',
      'finished',
    ]);
    expect(state.finishedAt).toBe(T0 + 135_000);
  });

  it('skips rest when restSec is 0', () => {
    const { seen, state } = run(start(3, 0));
    expect(seen).toEqual(['prepare 0', 'exercise 0', 'exercise 1', 'exercise 2', 'finished']);
    expect(state.finishedAt).toBe(T0 + 95_000);
  });

  it('does not drift when ticks are late', () => {
    const state = act(start(), 'tick', T0 + 7_900);
    expect(label(state)).toBe('exercise 0');
    expect(state.endsAt).toBe(T0 + 35_000);
  });

  it('catches up over several short phases', () => {
    const state = act(at(EXERCISE_0, T0, start(3, 1, 5)), 'tick', T0 + 7_000);
    expect(label(state)).toBe('exercise 1');
    expect(state.endsAt).toBe(T0 + 11_000);
  });
});

describe('pause and resume', () => {
  it('keeps the remaining time', () => {
    const paused = act(at(EXERCISE_0, T0), 'pause', T0 + 12_345);
    expect(remainingMs(paused, T0 + 500_000)).toBe(17_655);
    expect(act(paused, 'tick', T0 + 500_000)).toBe(paused);

    const resumed = act(paused, 'resume', T0 + 500_000);
    expect(resumed.status).toBe('running');
    expect(resumed.endsAt).toBe(T0 + 517_655);
  });

  it('advances first when the phase has just ended', () => {
    const paused = act(at(EXERCISE_0, T0), 'pause', T0 + 30_100);
    expect(label(paused)).toBe('rest 0');
    expect(remainingMs(paused, T0 + 30_100)).toBe(19_900);
  });
});

describe.each(['running', 'paused'] as const)('next and previous while %s', (status) => {
  const NOW = T0 + 1_000;
  /** `elapsed` ms into the phase reached after `presses` Next presses. */
  const inPhase = (presses: number, elapsed = 1_000) => {
    const state = at(presses, NOW - elapsed);
    return status === 'paused' ? act(state, 'pause', NOW) : state;
  };
  const expectFresh = (state: WorkoutState, name: string, seconds: number) => {
    expect(label(state)).toBe(name);
    expect(state.status).toBe(status);
    expect(remainingMs(state, NOW)).toBe(seconds * 1000);
  };

  it.each([
    ['prepare', PREPARE, 'exercise 0', 30],
    ['exercise', EXERCISE_0, 'rest 0', 20],
    ['rest', REST_0, 'exercise 1', 30],
  ])('next from %s', (_name, presses, expected, seconds) => {
    expectFresh(act(inPhase(presses), 'next', NOW), expected, seconds);
  });

  it('next on the last exercise finishes', () => {
    const state = act(inPhase(EXERCISE_2), 'next', NOW);
    expect(state.phase).toBe('finished');
    expect(state.finishedAt).toBe(NOW);
  });

  it('next with no rest goes to the next exercise', () => {
    let state = at(EXERCISE_0, T0, start(3, 0));
    if (status === 'paused') state = act(state, 'pause', NOW);
    expectFresh(act(state, 'next', NOW), 'exercise 1', 30);
  });

  it('previous restarts prepare', () => {
    expectFresh(act(inPhase(PREPARE), 'previous', NOW), 'prepare 0', 5);
  });

  it('previous restarts an exercise after more than 3 s', () => {
    expectFresh(act(inPhase(EXERCISE_1, 3_001), 'previous', NOW), 'exercise 1', 30);
  });

  it('previous within 3 s goes to the previous exercise', () => {
    expectFresh(act(inPhase(EXERCISE_1, 3_000), 'previous', NOW), 'exercise 0', 30);
  });

  it('previous on the first exercise restarts it', () => {
    expectFresh(act(inPhase(EXERCISE_0, 1_000), 'previous', NOW), 'exercise 0', 30);
  });

  it('previous during rest returns to the exercise just finished', () => {
    expectFresh(act(inPhase(REST_0), 'previous', NOW), 'exercise 0', 30);
  });

  it('does nothing once finished', () => {
    const done = act(inPhase(EXERCISE_2), 'next', NOW);
    expect(act(done, 'previous', NOW)).toBe(done);
    expect(act(done, 'next', NOW)).toBe(done);
  });
});

describe('interrupted timer', () => {
  it('tolerates a tick up to 3 s late', () => {
    const state = act(at(EXERCISE_0, T0), 'tick', T0 + 33_000);
    expect(label(state)).toBe('rest 0');
    expect(state.status).toBe('running');
  });

  it('moves one phase only and pauses at its start', () => {
    const state = act(at(EXERCISE_0, T0), 'tick', T0 + 600_000);
    expect(label(state)).toBe('rest 0');
    expect(state).toMatchObject({ status: 'paused', away: true });
    expect(remainingMs(state, T0 + 600_000)).toBe(20_000);

    const resumed = act(state, 'resume', T0 + 601_000);
    expect(resumed).toMatchObject({ status: 'running', away: false, endsAt: T0 + 621_000 });
  });

  it.each(['pause', 'next', 'previous'] as const)('ignores a late %s', (type) => {
    const state = act(at(EXERCISE_0, T0), type, T0 + 600_000);
    expect(label(state)).toBe('rest 0');
    expect(state.away).toBe(true);
  });

  it('finishes when the last exercise was interrupted', () => {
    const state = act(at(EXERCISE_2, T0), 'tick', T0 + 600_000);
    expect(state.phase).toBe('finished');
    expect(state.finishedAt).toBe(T0 + 30_000);
  });
});
