// Pure workout logic: no React or browser APIs. Every action carries the current time.

export const PREPARE_MS = 5000;
/** A tick this late means the device was locked or asleep. */
export const AWAY_MS = 3000;
/** Previous restarts the exercise once this much of it has elapsed. */
export const RESTART_AFTER_MS = 3000;

export type WorkoutConfig = { count: number; exerciseSec: number; restSec: number };

export type Phase = 'prepare' | 'exercise' | 'rest' | 'finished';

export type WorkoutState = {
  config: WorkoutConfig;
  phase: Phase;
  /** Current exercise. During rest, the exercise just finished. */
  index: number;
  /** Increases on every phase entry, including restarts. */
  seq: number;
  status: 'running' | 'paused';
  /** Phase end timestamp, meaningful while running. */
  endsAt: number;
  /** Time left, meaningful while paused. */
  remaining: number;
  /** Paused because the timer was interrupted. */
  away: boolean;
  startedAt: number;
  finishedAt: number | null;
};

export type WorkoutAction = {
  type: 'tick' | 'pause' | 'resume' | 'next' | 'previous';
  now: number;
};

export function createWorkout(config: WorkoutConfig, now: number): WorkoutState {
  return {
    config,
    phase: 'prepare',
    index: 0,
    seq: 0,
    status: 'running',
    endsAt: now + PREPARE_MS,
    remaining: PREPARE_MS,
    away: false,
    startedAt: now,
    finishedAt: null,
  };
}

export function remainingMs(state: WorkoutState, now: number): number {
  if (state.phase === 'finished') return 0;
  if (state.status === 'paused') return state.remaining;
  return Math.max(0, state.endsAt - now);
}

export function durationMs(config: WorkoutConfig, phase: Phase): number {
  switch (phase) {
    case 'prepare':
      return PREPARE_MS;
    case 'exercise':
      return config.exerciseSec * 1000;
    case 'rest':
      return config.restSec * 1000;
    case 'finished':
      return 0;
  }
}

/** Enters a phase whose clock starts at `from`, keeping the running or paused state. */
function enter(state: WorkoutState, phase: Phase, index: number, from: number): WorkoutState {
  const duration = durationMs(state.config, phase);
  return {
    ...state,
    phase,
    index,
    seq: state.seq + 1,
    endsAt: from + duration,
    remaining: duration,
    away: false,
    finishedAt: phase === 'finished' ? from : null,
  };
}

function following(state: WorkoutState, from: number): WorkoutState {
  const { config, phase, index } = state;
  switch (phase) {
    case 'prepare':
      return enter(state, 'exercise', 0, from);
    case 'exercise':
      if (index >= config.count - 1) return enter(state, 'finished', index, from);
      return config.restSec === 0
        ? enter(state, 'exercise', index + 1, from)
        : enter(state, 'rest', index, from);
    case 'rest':
      return enter(state, 'exercise', index + 1, from);
    case 'finished':
      return state;
  }
}

function previous(state: WorkoutState, now: number): WorkoutState {
  const { phase, index } = state;
  if (phase === 'exercise') {
    const elapsed = durationMs(state.config, phase) - remainingMs(state, now);
    const target = elapsed > RESTART_AFTER_MS ? index : Math.max(0, index - 1);
    return enter(state, 'exercise', target, now);
  }
  // Rest goes back to the exercise just finished; prepare restarts.
  return enter(state, phase === 'rest' ? 'exercise' : phase, index, now);
}

function isInterrupted(state: WorkoutState, now: number): boolean {
  return state.status === 'running' && now - state.endsAt > AWAY_MS;
}

/** Moves past every phase that has ended by `now`. */
function tick(state: WorkoutState, now: number): WorkoutState {
  if (state.phase === 'finished' || state.status === 'paused') return state;

  if (isInterrupted(state, now)) {
    const next = following(state, now);
    // An interrupted last exercise ends the session, at the time it was due.
    if (next.phase === 'finished') return { ...next, finishedAt: state.endsAt };
    return { ...next, status: 'paused', away: true };
  }

  let current = state;
  // The next phase starts where the previous one ended, not at the tick time.
  while (current.phase !== 'finished' && current.endsAt <= now) {
    current = following(current, current.endsAt);
  }
  return current;
}

export function workoutReducer(state: WorkoutState, action: WorkoutAction): WorkoutState {
  const { type, now } = action;
  if (state.phase === 'finished') return state;
  // A late action first reports the interruption and is otherwise ignored.
  if (type === 'tick' || isInterrupted(state, now)) return tick(state, now);

  switch (type) {
    case 'pause': {
      const current = tick(state, now);
      if (current.phase === 'finished' || current.status === 'paused') return current;
      return { ...current, status: 'paused', remaining: current.endsAt - now };
    }
    case 'resume':
      if (state.status === 'running') return state;
      return { ...state, status: 'running', away: false, endsAt: now + state.remaining };
    case 'next':
      return following(state, now);
    case 'previous':
      return previous(state, now);
  }
}
