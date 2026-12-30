import { useState } from 'react';
import { DurationField } from '../components/DurationField';
import { Header } from '../components/Header';
import { EXERCISE_SEC, REST_SEC } from '../data/limits';
import { estimateSec, formatDuration } from '../format';
import type { Session } from '../types';

type Props = {
  session: Session;
  titles: string[];
  onStart: (exerciseSec: number, restSec: number) => void;
};

export function SessionStart({ session, titles, onStart }: Props) {
  const [exerciseSec, setExerciseSec] = useState(session.exerciseSec);
  const [restSec, setRestSec] = useState(session.restSec);

  return (
    <main className="page">
      <Header title={session.title} />

      {titles.length === 0 ? (
        <p className="muted">This session has no exercises. Add some in the Editor.</p>
      ) : (
        <ol className="exercise-list">
          {titles.map((title, i) => (
            <li key={i}>{title}</li>
          ))}
        </ol>
      )}

      <div className="card">
        <DurationField label="Exercise time" value={exerciseSec} onChange={setExerciseSec} {...EXERCISE_SEC} />
        <DurationField label="Rest time" value={restSec} onChange={setRestSec} {...REST_SEC} />
        <p className="estimate">
          Estimated total: <strong>{formatDuration(estimateSec(titles.length, exerciseSec, restSec))}</strong>
        </p>
      </div>

      <button
        type="button"
        className="button primary big sticky-start"
        disabled={titles.length === 0}
        onClick={() => onStart(exerciseSec, restSec)}
      >
        Start
      </button>
    </main>
  );
}
