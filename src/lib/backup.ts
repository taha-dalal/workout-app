const PREFIX = 'workout-app:';
const APP = 'workout-tracker-backup';

/** Everything this app saved on this device, as a backup file's text. */
export function makeBackup(store: Storage = localStorage): string {
  const data: Record<string, unknown> = {};
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i)!;
    if (k.startsWith(PREFIX)) data[k.slice(PREFIX.length)] = JSON.parse(store.getItem(k)!);
  }
  return JSON.stringify({ app: APP, version: 1, savedAt: new Date().toISOString(), data });
}

/** Check a backup file. Returns its data, or throws a message a person can read. */
export function readBackup(text: string): Record<string, unknown> {
  let b: unknown;
  try {
    b = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a workout backup.");
  }
  const o = b as { app?: string; data?: unknown };
  if (o?.app !== APP || !o.data || typeof o.data !== 'object') throw new Error("That file isn't a workout backup.");
  const d = o.data as Record<string, unknown>;
  // the pieces that must have the right shape, or the app breaks after restoring
  for (const k of ['logs', 'routine', 'calLogs', 'customExercises'])
    if (k in d && !Array.isArray(d[k])) throw new Error('That backup file is damaged.');
  return d;
}

/** Replace this device's data with the backup's. */
export function restoreBackup(data: Record<string, unknown>, store: Storage = localStorage) {
  const old = Array.from({ length: store.length }, (_, i) => store.key(i)!).filter((k) => k.startsWith(PREFIX));
  old.forEach((k) => store.removeItem(k));
  for (const [k, v] of Object.entries(data)) store.setItem(PREFIX + k, JSON.stringify(v));
}

/** Phone: open the share sheet (save to Files, iCloud, email...). Computer: download the file. */
export async function shareBackup() {
  const name = `workout-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([makeBackup()], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Workout backup' });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false; // they closed the share sheet
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.append(a); // some browsers ignore clicks on links that aren't in the page
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
