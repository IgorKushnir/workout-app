import { useState } from 'react';
import { App } from './App';
import { loadAppData, saveAppData, type LoadResult } from './data/storage';
import { seed } from './data/seed';
import { download } from './download';

function load(): LoadResult {
  try {
    return loadAppData(localStorage);
  } catch {
    // Storage is blocked: run on the seed. App reports that saving fails.
    return { ok: true, data: seed };
  }
}

export function Root() {
  const [result, setResult] = useState(load);
  if (result.ok) return <App initial={result.data} />;

  const reset = () => {
    if (!window.confirm('Delete the stored data and start again with the sample sessions?')) return;
    saveAppData(localStorage, seed);
    setResult({ ok: true, data: seed });
  };

  return (
    <main className="page">
      <h1>Stored data could not be read</h1>
      <p>{result.error}.</p>
      <p className="muted">Nothing has been changed. Download the data before you reset it.</p>
      <div className="stack">
        <button type="button" className="button primary" onClick={() => download('workout-timer-raw.json', result.raw)}>
          Download raw data
        </button>
        <button type="button" className="button danger" onClick={reset}>
          Reset
        </button>
      </div>
    </main>
  );
}
