import { describe, expect, it } from 'vitest';
import { fixture } from './fixture';
import { seed } from './seed';
import { loadAppData, STORAGE_KEY } from './storage';
import { parseAppData } from './validate';

const withSession = (patch: object) =>
  JSON.stringify({ ...fixture, sessions: [{ ...fixture.sessions[0], ...patch }] });

describe('import validation', () => {
  it('accepts valid data and restores it exactly', () => {
    const data = {
      ...fixture,
      soundOn: false,
      sessions: [
        { ...fixture.sessions[0]!, exerciseIds: ['plank', 'plank'], lastCompletedAt: '2027-01-04T10:00:00.000Z' },
      ],
    };
    expect(parseAppData(JSON.stringify(data))).toEqual({ ok: true, data });
  });

  it('keeps an optional description', () => {
    const data = {
      ...fixture,
      exercises: fixture.exercises.map((e) => ({ ...e, description: 'How to do it' })),
    };
    expect(parseAppData(JSON.stringify(data))).toEqual({ ok: true, data });
  });

  it('rejects a description that is not text', () => {
    const exercises = [{ ...fixture.exercises[0], description: 5 }, ...fixture.exercises.slice(1)];
    expect(parseAppData(JSON.stringify({ ...fixture, exercises })).ok).toBe(false);
  });

  it('rejects malformed JSON', () => {
    expect(parseAppData('{"schemaVersion": 1,')).toEqual({ ok: false, error: 'Not valid JSON' });
  });

  it.each([
    ['not an object', '[]'],
    ['wrong version', JSON.stringify({ ...fixture, schemaVersion: 2 })],
    ['missing sessions', JSON.stringify({ ...fixture, sessions: undefined })],
    ['wrong soundOn', JSON.stringify({ ...fixture, soundOn: 'yes' })],
    ['exercise time too short', withSession({ exerciseSec: 4 })],
    ['fractional rest', withSession({ restSec: 1.5 })],
    ['bad timestamp', withSession({ lastCompletedAt: 'yesterday' })],
    ['duplicate exercise id', JSON.stringify({ ...fixture, exercises: [...fixture.exercises, fixture.exercises[0]] })],
  ])('rejects the wrong schema: %s', (_name, text) => {
    expect(parseAppData(text).ok).toBe(false);
  });

  it('rejects an unknown exercise id', () => {
    const result = parseAppData(withSession({ exerciseIds: ['nope'] }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('unknown exercise "nope"');
  });
});

describe('loading storage', () => {
  const storage = (value: string | null) => ({
    getItem: (key: string) => (key === STORAGE_KEY ? value : null),
  });

  it('uses the seed on first run', () => {
    expect(loadAppData(storage(null))).toEqual({ ok: true, data: seed });
  });

  it('keeps the raw text of invalid data', () => {
    expect(loadAppData(storage('oops'))).toMatchObject({ ok: false, raw: 'oops' });
  });
});
