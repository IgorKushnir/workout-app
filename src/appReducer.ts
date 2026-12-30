import { DEFAULT_EXERCISE_SEC, DEFAULT_REST_SEC } from './data/limits';
import type { AppData, Session } from './types';

export type AppAction =
  | { type: 'replace'; data: AppData }
  | { type: 'setSound'; on: boolean }
  | { type: 'addExercises'; titles: string[]; newId: () => string }
  | { type: 'renameExercise'; id: string; title: string }
  | { type: 'describeExercise'; id: string; description: string }
  | { type: 'deleteExercise'; id: string }
  | { type: 'addSession'; id: string; title: string }
  | { type: 'updateSession'; id: string; patch: Partial<Omit<Session, 'id'>> }
  | { type: 'deleteSession'; id: string }
  | { type: 'moveSession'; index: number; by: -1 | 1 };

/** Returns a copy with the item at `index` swapped with its neighbour. */
export function move<T>(items: T[], index: number, by: -1 | 1): T[] {
  const a = items[index];
  const b = items[index + by];
  if (a === undefined || b === undefined) return items;
  const copy = [...items];
  copy[index] = b;
  copy[index + by] = a;
  return copy;
}

export function appReducer(data: AppData, action: AppAction): AppData {
  switch (action.type) {
    case 'replace':
      return action.data;
    case 'setSound':
      return { ...data, soundOn: action.on };
    case 'addExercises': {
      const added = action.titles
        .map((title) => title.trim())
        .filter((title) => title !== '')
        .map((title) => ({ id: action.newId(), title }));
      return { ...data, exercises: [...data.exercises, ...added] };
    }
    case 'renameExercise':
      return {
        ...data,
        exercises: data.exercises.map((e) =>
          e.id === action.id ? { ...e, title: action.title } : e,
        ),
      };
    case 'describeExercise':
      return {
        ...data,
        exercises: data.exercises.map((e) => {
          if (e.id !== action.id) return e;
          const { description: _old, ...rest } = e;
          const description = action.description.trim();
          return description === '' ? rest : { ...rest, description };
        }),
      };
    case 'deleteExercise':
      return {
        ...data,
        exercises: data.exercises.filter((e) => e.id !== action.id),
        sessions: data.sessions.map((s) => ({
          ...s,
          exerciseIds: s.exerciseIds.filter((id) => id !== action.id),
        })),
      };
    case 'addSession':
      return {
        ...data,
        sessions: [
          ...data.sessions,
          {
            id: action.id,
            title: action.title,
            exerciseIds: [],
            exerciseSec: DEFAULT_EXERCISE_SEC,
            restSec: DEFAULT_REST_SEC,
            lastCompletedAt: null,
          },
        ],
      };
    case 'updateSession':
      return {
        ...data,
        sessions: data.sessions.map((s) =>
          s.id === action.id ? { ...s, ...action.patch } : s,
        ),
      };
    case 'deleteSession':
      return { ...data, sessions: data.sessions.filter((s) => s.id !== action.id) };
    case 'moveSession':
      return { ...data, sessions: move(data.sessions, action.index, action.by) };
  }
}
