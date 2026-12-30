import { describe, expect, it } from 'vitest';
import { findNextSession, isDoneToday } from './queue';
import type { Session } from './types';

const session = (id: string, lastCompletedAt: string | null = null): Session => ({
  id,
  title: id,
  exerciseIds: [],
  exerciseSec: 30,
  restSec: 30,
  lastCompletedAt,
});

// Local time.
const at = (day: number, hour = 12) => new Date(2027, 0, day, hour).toISOString();

describe('next session', () => {
  const next = (...sessions: Session[]) => findNextSession(sessions)?.id;

  it('starts with the first session', () => {
    expect(next(session('a'), session('b'))).toBe('a');
  });

  it('follows the most recently completed session', () => {
    expect(next(session('a', at(1)), session('b', at(2)), session('c'))).toBe('c');
    // Doing an earlier session again moves the queue back to it.
    expect(next(session('a', at(3)), session('b', at(2)), session('c'))).toBe('b');
  });

  it('wraps from the last session to the first', () => {
    expect(next(session('a', at(1)), session('b', at(2)))).toBe('a');
  });

  it('returns null without sessions', () => {
    expect(findNextSession([])).toBeNull();
  });
});

describe('done today', () => {
  const now = new Date(2027, 0, 4, 12);

  it('compares local dates', () => {
    expect(isDoneToday(session('a', at(4, 0)), now)).toBe(true);
    expect(isDoneToday(session('a', at(3, 23)), now)).toBe(false);
    expect(isDoneToday(session('a'), now)).toBe(false);
  });
});
