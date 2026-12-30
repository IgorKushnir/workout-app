import { useEffect, useState } from 'react';

/** Keeps the screen on while `active`. Returns true when that is not possible. */
export function useWakeLock(active: boolean): boolean {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!active) return;
    if (!('wakeLock' in navigator)) {
      setFailed(true);
      return;
    }
    let lock: WakeLockSentinel | null = null;
    let pending = false;
    let done = false;

    // The browser drops the lock when the page is hidden, so ask again on return.
    const request = async () => {
      if (pending || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
      pending = true;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (done) void next.release();
        else {
          lock = next;
          setFailed(false);
        }
      } catch {
        if (!done) setFailed(true);
      } finally {
        pending = false;
      }
    };

    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      done = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release().catch(() => {});
    };
  }, [active]);

  return active && failed;
}
