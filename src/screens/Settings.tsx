import { useState, type ChangeEvent, type Dispatch } from 'react';
import type { AppAction } from '../appReducer';
import { Header } from '../components/Header';
import { parseAppData } from '../data/validate';
import { download } from '../download';
import type { AppData } from '../types';

type Props = { data: AppData; dispatch: Dispatch<AppAction> };

export function Settings({ data, dispatch }: Props) {
  const [message, setMessage] = useState('');

  const exportData = () => {
    const date = new Date().toLocaleDateString('sv'); // YYYY-MM-DD, local time
    download(`workout-timer-${date}.json`, JSON.stringify(data, null, 2));
  };

  const importData = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setMessage('');
    try {
      const result = parseAppData(await file.text());
      if (!result.ok) setMessage(`Import failed: ${result.error}.`);
      else if (window.confirm('Replace all current data with the contents of this file?')) {
        dispatch({ type: 'replace', data: result.data });
        setMessage('Data imported.');
      }
    } catch {
      setMessage('Import failed: the file could not be read.');
    } finally {
      // Lets the same file be picked again.
      input.value = '';
    }
  };

  return (
    <main className="page">
      <Header title="Settings" />

      <label className="card toggle">
        Sound
        <input
          type="checkbox"
          checked={data.soundOn}
          onChange={(event) => dispatch({ type: 'setSound', on: event.target.checked })}
        />
      </label>

      <div className="stack">
        <button type="button" onClick={exportData}>
          Export data
        </button>
        <label className="stack">
          Import data
          <input type="file" accept="application/json,.json" onChange={importData} />
        </label>
        <p role="status">{message}</p>
      </div>
    </main>
  );
}
