import { useEffect, useRef } from 'react';

// One history entry is shared by all open overlays; Back closes the top one.
const open: (() => void)[] = [];
let ignorePops = 0;
addEventListener('popstate', () => {
  if (ignorePops > 0) return void ignorePops--;
  open[open.length - 1]?.();
  // another overlay is still open underneath: give it its own Back step
  if (open.length > 1) history.pushState({ overlay: true }, '');
});

/** Phone Back button closes this overlay instead of leaving the app. */
export function useBackClose(close: () => void) {
  const ref = useRef(close);
  ref.current = close;
  useEffect(() => {
    const entry = () => ref.current();
    if (!open.length && !history.state?.overlay) history.pushState({ overlay: true }, '');
    open.push(entry);
    return () => {
      open.splice(open.indexOf(entry), 1);
      // deferred so a quick remount (or the next overlay) can reuse the entry;
      // if the overlay navigated to a new tab, state is no longer ours and history is left alone
      setTimeout(() => {
        if (!open.length && history.state?.overlay) {
          ignorePops++;
          history.back();
        }
      });
    };
  }, []);
}

/** Keep the screen awake while mounted (workout in progress). Silently does nothing where unsupported. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const get = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (gone) lock.release();
      } catch {
        /* battery saver or not allowed */
      }
    };
    get();
    // the browser drops the lock when the app is hidden; take it again on return
    document.addEventListener('visibilitychange', get);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', get);
      lock?.release().catch(() => {});
    };
  }, []);
}
