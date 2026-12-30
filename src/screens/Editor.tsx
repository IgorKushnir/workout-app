import { useState, type Dispatch } from 'react';
import type { AppAction } from '../appReducer';
import { DescriptionInput } from '../components/DescriptionInput';
import { Header } from '../components/Header';
import { MoveButtons } from '../components/MoveButtons';
import { NameInput } from '../components/NameInput';
import { exerciseCount } from '../format';
import { newId } from '../id';
import type { AppData, Exercise } from '../types';

type Props = { data: AppData; dispatch: Dispatch<AppAction> };

export const editSessionHref = (id: string) => `#/editor/session/${encodeURIComponent(id)}`;

export function Editor({ data, dispatch }: Props) {
  const [sessionTitle, setSessionTitle] = useState('');
  const [exerciseTitle, setExerciseTitle] = useState('');
  const [bulk, setBulk] = useState('');

  const addExercises = (titles: string[]) => dispatch({ type: 'addExercises', titles, newId });

  const deleteExercise = (exercise: Exercise) => {
    const used = data.sessions.filter((s) => s.exerciseIds.includes(exercise.id));
    if (used.length > 0) {
      const names = used.map((s) => s.title).join(', ');
      if (!window.confirm(`"${exercise.title}" is used in: ${names}. Delete it and remove it from these sessions?`)) {
        return;
      }
    }
    dispatch({ type: 'deleteExercise', id: exercise.id });
  };

  return (
    <main className="page">
      <Header title="Editor" />

      <h2>Sessions</h2>
      <ul className="list">
        {data.sessions.map((session, i) => (
          <li className="row" key={session.id}>
            <a className="button grow row-link" href={editSessionHref(session.id)}>
              <strong>{session.title}</strong>
              <span className="muted">
                {exerciseCount(session.exerciseIds.length)}
              </span>
            </a>
            <MoveButtons
              name={session.title}
              index={i}
              length={data.sessions.length}
              onMove={(by) => dispatch({ type: 'moveSession', index: i, by })}
            />
            <button
              type="button"
              className="danger"
              aria-label={`Delete session ${session.title}`}
              onClick={() => {
                if (window.confirm(`Delete the session "${session.title}"?`)) {
                  dispatch({ type: 'deleteSession', id: session.id });
                }
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault();
          const title = sessionTitle.trim();
          if (title === '') return;
          const id = newId();
          dispatch({ type: 'addSession', id, title });
          setSessionTitle('');
          window.location.hash = editSessionHref(id);
        }}
      >
        <input
          className="grow"
          aria-label="New session title"
          placeholder="New session"
          value={sessionTitle}
          onChange={(event) => setSessionTitle(event.target.value)}
        />
        <button disabled={sessionTitle.trim() === ''}>Add</button>
      </form>

      <h2>Exercises</h2>
      <ul className="list">
        {data.exercises.map((exercise) => (
          <li className="row row-top" key={exercise.id}>
            <div className="grow">
              <NameInput
                label={`Name of ${exercise.title}`}
                value={exercise.title}
                onChange={(title) => dispatch({ type: 'renameExercise', id: exercise.id, title })}
              />
              <DescriptionInput
                name={exercise.title}
                value={exercise.description ?? ''}
                onChange={(description) =>
                  dispatch({ type: 'describeExercise', id: exercise.id, description })
                }
              />
            </div>
            <button
              type="button"
              className="danger"
              aria-label={`Delete exercise ${exercise.title}`}
              onClick={() => deleteExercise(exercise)}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault();
          addExercises([exerciseTitle]);
          setExerciseTitle('');
        }}
      >
        <input
          className="grow"
          aria-label="New exercise title"
          placeholder="New exercise"
          value={exerciseTitle}
          onChange={(event) => setExerciseTitle(event.target.value)}
        />
        <button disabled={exerciseTitle.trim() === ''}>Add</button>
      </form>

      <div className="stack">
        <label htmlFor="bulk">Add several, one title per line</label>
        <textarea id="bulk" rows={5} value={bulk} onChange={(event) => setBulk(event.target.value)} />
        <button
          type="button"
          disabled={bulk.trim() === ''}
          onClick={() => {
            addExercises(bulk.split('\n'));
            setBulk('');
          }}
        >
          Add all
        </button>
      </div>
    </main>
  );
}
