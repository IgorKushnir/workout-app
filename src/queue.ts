import type { Session } from './types';

/**
 * Sessions form a queue in display order. The next one follows the session
 * completed most recently, and the last is followed by the first.
 */
export function findNextSession(sessions: Session[]): Session | null {
  let latest = -1;
  let latestTime = -Infinity;
  sessions.forEach((session, i) => {
    if (session.lastCompletedAt === null) return;
    const time = Date.parse(session.lastCompletedAt);
    if (time > latestTime) {
      latest = i;
      latestTime = time;
    }
  });
  return sessions[(latest + 1) % sessions.length] ?? null;
}

export function isDoneToday(session: Session, now: Date): boolean {
  if (session.lastCompletedAt === null) return false;
  return new Date(session.lastCompletedAt).toDateString() === now.toDateString();
}
