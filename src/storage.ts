import { useEffect, useState } from 'react';

const PREFIX = 'workout-app:';

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.error('Could not save', key, e); // storage full or blocked: keep the app running
  }
}

/** useState that persists to localStorage under `key`. */
export function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => load(key, fallback));
  useEffect(() => save(key, value), [key, value]);
  // another tab / the installed app changed it: pick that up instead of overwriting it later
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === PREFIX + key && e.newValue !== null) setValue(JSON.parse(e.newValue) as T);
    };
    addEventListener('storage', onStorage);
    return () => removeEventListener('storage', onStorage);
  }, [key]);
  return [value, setValue] as const;
}

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
