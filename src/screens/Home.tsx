import { estimateSec, exerciseCount, formatDuration } from '../format';
import { findNextSession, isDoneToday } from '../queue';
import type { Session } from '../types';
import { sessionHref } from '../useHashRoute';
import { useNow } from '../useNow';

function summary(session: Session) {
  const count = session.exerciseIds.length;
  const total = formatDuration(estimateSec(count, session.exerciseSec, session.restSec));
  return `${exerciseCount(count)} · ${total}`;
}

export function Home({ sessions }: { sessions: Session[] }) {
  const now = useNow();
  const next = findNextSession(sessions);

  return (
    <main className="page">
      <header className="header header-home">
        <h1>Workout Timer</h1>
        <nav>
          <a className="button" href="#/editor">
            Editor
          </a>
          <a className="button" href="#/settings">
            Settings
          </a>
        </nav>
      </header>

      {next && (
        <section className="card next" aria-label="Next session">
          <p className="eyebrow">
            Next · {sessions.indexOf(next) + 1} of {sessions.length}
          </p>
          <h2>{next.title}</h2>
          <p className="muted">{summary(next)}</p>
          {isDoneToday(next, now) && <p className="done">✓ Done today</p>}
          <a className="button primary big" href={sessionHref(next.id)}>
            Start
          </a>
        </section>
      )}

      <h2>All sessions</h2>
      {sessions.length === 0 && <p className="muted">No sessions yet. Add one in the Editor.</p>}
      <ul className="list">
        {sessions.map((session) => (
          <li key={session.id}>
            <a className="card session-link" href={sessionHref(session.id)}>
              <span className="session-title">{session.title}</span>
              <span className="muted">{summary(session)}</span>
              {isDoneToday(session, now) && <span className="done">✓ Done today</span>}
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
