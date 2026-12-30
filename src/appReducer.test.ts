import { describe, expect, it } from 'vitest';
import { appReducer, type AppAction } from './appReducer';
import { fixture } from './data/fixture';
import { validateAppData } from './data/validate';

describe('editing data', () => {
  it('removes a deleted exercise from every session', () => {
    const data = appReducer(fixture, { type: 'deleteExercise', id: 'plank' });
    expect(data.exercises.map((e) => e.id)).not.toContain('plank');
    expect(data.sessions.flatMap((s) => s.exerciseIds)).not.toContain('plank');
    expect(validateAppData(data).ok).toBe(true);
  });

  it('sets a description and removes it when blank', () => {
    const describeSquats = (description: string) =>
      ({ type: 'describeExercise', id: 'squats', description }) as const;
    const described = appReducer(fixture, describeSquats(' Chest up \n'));
    expect(described.exercises[0]?.description).toBe('Chest up');
    expect(appReducer(described, describeSquats('  ')).exercises[0]).toEqual(fixture.exercises[0]);
  });

  it('bulk adds trimmed titles and ignores blank lines', () => {
    let n = 0;
    const data = appReducer(fixture, {
      type: 'addExercises',
      titles: ' Burpees \r\n\n   \nDips'.split('\n'),
      newId: () => `new-${(n += 1)}`,
    });
    expect(data.exercises.slice(fixture.exercises.length)).toEqual([
      { id: 'new-1', title: 'Burpees' },
      { id: 'new-2', title: 'Dips' },
    ]);
  });

  it('keeps data valid through session changes', () => {
    const actions: AppAction[] = [
      { type: 'addSession', id: 'c', title: 'C' },
      { type: 'moveSession', index: 2, by: -1 },
      { type: 'updateSession', id: 'c', patch: { exerciseSec: 45, restSec: 35 } },
    ];
    const data = actions.reduce(appReducer, fixture);
    expect(data.sessions.map((s) => s.id)).toEqual(['sample-a', 'c', 'sample-b']);
    // Other sessions keep their values.
    expect(data.sessions[0]).toBe(fixture.sessions[0]);
    expect(validateAppData(data).ok).toBe(true);
  });
});
