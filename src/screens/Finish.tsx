import { formatDuration } from '../format';

export function Finish({ elapsedSec, onHome }: { elapsedSec: number; onHome: () => void }) {
  return (
    <main className="page finish">
      <h1>Session complete</h1>
      <p className="muted">Total time</p>
      <p className="finish-time">{formatDuration(elapsedSec)}</p>
      <button type="button" className="button primary big" onClick={onHome} autoFocus>
        Home
      </button>
    </main>
  );
}
