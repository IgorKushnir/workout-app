import { useEffect, useReducer, useState } from 'react';
import { appReducer, type AppAction } from './appReducer';
import { saveAppData, STORAGE_KEY } from './data/storage';
import { parseAppData } from './data/validate';
import { Editor } from './screens/Editor';
import { Home } from './screens/Home';
import { SessionEditor } from './screens/SessionEditor';
import { SessionStart } from './screens/SessionStart';
import { Settings } from './screens/Settings';
import { Workout } from './screens/Workout';
import { unlockAudio } from './sound';
import type { AppData, Exercise } from './types';
import { useHashRoute } from './useHashRoute';

/** Snapshot taken at Start, so later edits do not change a running workout. */
type Run = { sessionId: string; exercises: Exercise[]; exerciseSec: number; restSec: number };

export function App({ initial }: { initial: AppData }) {
  const [data, dispatch] = useReducer<AppData, [AppAction]>(appReducer, initial);
  const [saveFailed, setSaveFailed] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const route = useHashRoute();
  const path = route.join('/');

  useEffect(() => {
    try {
      saveAppData(localStorage, data);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [data]);

  // Keep a second open tab from overwriting newer data with stale data.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || event.newValue === null) return;
      const result = parseAppData(event.newValue);
      if (result.ok) dispatch({ type: 'replace', data: result.data });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  if (run) {
    return (
      <Workout
        exercises={run.exercises}
        config={{ exerciseSec: run.exerciseSec, restSec: run.restSec }}
        soundOn={data.soundOn}
        onCompleted={(finishedAt) =>
          dispatch({
            type: 'updateSession',
            id: run.sessionId,
            patch: { lastCompletedAt: new Date(finishedAt).toISOString() },
          })
        }
        onExit={() => {
          setRun(null);
          window.location.hash = '#/';
        }}
      />
    );
  }

  const exerciseOf = new Map(data.exercises.map((e) => [e.id, e]));
  const session = route[0] === 'session' ? data.sessions.find((s) => s.id === route[1]) : undefined;

  const screen = () => {
    if (session) {
      // Validation and the reducer keep every id in a session known.
      const exercises = session.exerciseIds.flatMap((id) => exerciseOf.get(id) ?? []);
      return (
        <SessionStart
          key={session.id}
          session={session}
          titles={exercises.map((e) => e.title)}
          onStart={(exerciseSec, restSec) => {
            unlockAudio();
            dispatch({ type: 'updateSession', id: session.id, patch: { exerciseSec, restSec } });
            setRun({ sessionId: session.id, exercises, exerciseSec, restSec });
          }}
        />
      );
    }
    if (route[0] === 'editor') {
      const edited = route[1] === 'session' ? data.sessions.find((s) => s.id === route[2]) : undefined;
      return edited ? (
        <SessionEditor key={edited.id} session={edited} exercises={data.exercises} dispatch={dispatch} />
      ) : (
        <Editor data={data} dispatch={dispatch} />
      );
    }
    if (route[0] === 'settings') return <Settings data={data} dispatch={dispatch} />;
    return <Home sessions={data.sessions} />;
  };

  return (
    <>
      {saveFailed && (
        <p className="banner" role="alert">
          Changes could not be saved on this device.
        </p>
      )}
      {screen()}
    </>
  );
}
