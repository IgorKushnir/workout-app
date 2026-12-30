import { useEffect, useReducer, useRef, useState } from 'react';
import { play, unlockAudio } from '../sound';
import type { Exercise } from '../types';
import { useWakeLock } from '../useWakeLock';
import { cuesFor } from '../workout/cues';
import {
  createWorkout,
  remainingMs,
  workoutReducer,
  type Phase,
  type WorkoutAction,
  type WorkoutConfig,
} from '../workout/reducer';
import { Finish } from './Finish';

const TICK_MS = 200;

const PHASE_LABELS: Record<Exclude<Phase, 'finished'>, string> = {
  prepare: 'Get ready',
  exercise: 'Exercise',
  rest: 'Rest',
};

type Props = {
  exercises: Exercise[];
  config: Omit<WorkoutConfig, 'count'>;
  soundOn: boolean;
  onCompleted: (finishedAt: number) => void;
  onExit: () => void;
};

export function Workout({ exercises, config, soundOn, onCompleted, onExit }: Props) {
  const [state, dispatch] = useReducer(workoutReducer, undefined, () =>
    createWorkout({ ...config, count: exercises.length }, Date.now()),
  );
  const [now, setNow] = useState(() => Date.now());
  const quitDialog = useRef<HTMLDialogElement>(null);

  const finished = state.phase === 'finished';
  const paused = state.status === 'paused';

  const screenNote = useWakeLock(!finished);

  const send = (type: WorkoutAction['type']) => {
    // Phones can suspend audio during a workout; a press brings it back.
    unlockAudio();
    const time = Date.now();
    setNow(time);
    dispatch({ type, now: time });
  };
  const togglePause = () => send(paused ? 'resume' : 'pause');

  useEffect(() => {
    if (finished) return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      dispatch({ type: 'tick', now: time });
    };
    const timer = window.setInterval(tick, TICK_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [finished]);

  // The effect must run once per finished workout, whatever the parent re-renders.
  const { finishedAt } = state;
  const reportCompleted = useRef(onCompleted);
  useEffect(() => {
    if (finishedAt !== null) reportCompleted.current(finishedAt);
  }, [finishedAt]);

  // Every render is checked; the set makes each cue play once.
  const played = useRef(new Set<string>());
  useEffect(() => {
    for (const { key, cue } of cuesFor(state, now)) {
      if (played.current.has(key)) continue;
      played.current.add(key);
      if (soundOn) play(cue);
    }
  }, [state, now, soundOn]);

  // Keyboard shortcuts. The ref keeps the listeners stable across renders.
  const keys = useRef<Record<string, () => void>>({});
  keys.current = {
    ' ': togglePause,
    ArrowLeft: () => send('previous'),
    ArrowRight: () => send('next'),
  };
  useEffect(() => {
    if (finished) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || quitDialog.current?.open) return;
      const run = keys.current[event.key];
      if (!run) return;
      // Also stops Space from clicking whichever button has focus.
      event.preventDefault();
      if (event.type === 'keydown' && !event.repeat) run();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, [finished]);

  // The browser's Back button asks before leaving a workout.
  useEffect(() => {
    if (finished) return;
    const here = window.location.hash;
    const onHashChange = () => {
      if (window.location.hash === here) return;
      window.history.pushState(null, '', here);
      if (!quitDialog.current?.open) quitDialog.current?.showModal();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [finished]);

  if (state.phase === 'finished') {
    return <Finish elapsedSec={((state.finishedAt ?? now) - state.startedAt) / 1000} onHome={onExit} />;
  }

  const exercising = state.phase === 'exercise';
  // The current exercise, or during prepare and rest the one coming up.
  const shown = exercises[exercising || state.phase === 'prepare' ? state.index : state.index + 1];
  const title = shown?.title ?? '';
  // A long description gets more room, at the expense of the countdown's size.
  const wordy = (shown?.description?.length ?? 0) > 80;

  return (
    <main className={`workout phase-${state.phase}${wordy ? ' wordy' : ''}`}>
      <div className="workout-top">
        <p className="phase-label" role="status">
          {PHASE_LABELS[state.phase]}
          {paused && ' · Paused'}
        </p>
        <p className="progress">
          {state.index + 1} / {exercises.length}
        </p>
      </div>

      <div className="workout-middle">
        {state.away && <p className="notice">Paused while you were away</p>}
        {!exercising && <p className="next-label">Next</p>}
        <div className="title-box">
          <h1 className={title.length > 40 ? 'workout-title long' : 'workout-title'}>{title}</h1>
          {shown?.description && <p className="workout-description">{shown.description}</p>}
        </div>
        <p className="countdown" role="timer">
          {Math.ceil(remainingMs(state, now) / 1000)}
        </p>
      </div>

      {screenNote && <p className="screen-note">The screen may turn off during this workout.</p>}

      <div className="controls">
        <button type="button" className="control-main" onClick={togglePause}>
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button type="button" onClick={() => send('previous')}>
          Previous
        </button>
        <button type="button" onClick={() => send('next')}>
          Next
        </button>
        <button type="button" onClick={() => quitDialog.current?.showModal()}>
          Quit
        </button>
      </div>

      <dialog ref={quitDialog} aria-labelledby="quit-title">
        <h2 id="quit-title">Quit this workout?</h2>
        <p>It will not be marked as done.</p>
        <form method="dialog" className="dialog-actions">
          <button autoFocus>Keep going</button>
          <button type="button" className="danger" onClick={onExit}>
            Quit
          </button>
        </form>
      </dialog>
    </main>
  );
}
