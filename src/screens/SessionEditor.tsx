import { useState, type Dispatch } from 'react';
import { move, type AppAction } from '../appReducer';
import { Header } from '../components/Header';
import { MoveButtons } from '../components/MoveButtons';
import { NameInput } from '../components/NameInput';
import type { Exercise, Session } from '../types';

type Props = { session: Session; exercises: Exercise[]; dispatch: Dispatch<AppAction> };

export function SessionEditor({ session, exercises, dispatch }: Props) {
  const [selected, setSelected] = useState('');
  const titleOf = new Map(exercises.map((e) => [e.id, e.title]));
  const ids = session.exerciseIds;
  const chosen = titleOf.has(selected) ? selected : (exercises[0]?.id ?? '');

  const update = (patch: Partial<Omit<Session, 'id'>>) =>
    dispatch({ type: 'updateSession', id: session.id, patch });

  return (
    <main className="page">
      <Header title="Edit session" back="#/editor" />

      <div className="stack">
        <NameInput label="Session title" value={session.title} onChange={(title) => update({ title })} />
      </div>

      <h2>Exercises</h2>
      {ids.length === 0 && <p className="muted">No exercises yet.</p>}
      <ol className="list">
        {ids.map((id, i) => {
          const title = titleOf.get(id) ?? '';
          return (
            <li className="row" key={`${i}-${id}`}>
              <span className="grow">
                {i + 1}. {title}
              </span>
              <MoveButtons
                name={title}
                index={i}
                length={ids.length}
                onMove={(by) => update({ exerciseIds: move(ids, i, by) })}
              />
              <button
                type="button"
                className="danger"
                aria-label={`Remove ${title}`}
                onClick={() => update({ exerciseIds: ids.filter((_, j) => j !== i) })}
              >
                ✕
              </button>
            </li>
          );
        })}
      </ol>

      {exercises.length === 0 ? (
        <p className="muted">
          Create exercises in the <a href="#/editor">Editor</a> first.
        </p>
      ) : (
        <div className="row">
          <select
            className="grow"
            aria-label="Exercise to add"
            value={chosen}
            onChange={(event) => setSelected(event.target.value)}
          >
            {exercises.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => update({ exerciseIds: [...ids, chosen] })}>
            Add
          </button>
        </div>
      )}
    </main>
  );
}
