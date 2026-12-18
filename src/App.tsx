import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { BicepsFlexed, BookOpen, ClipboardList, House, PersonStanding, TrendingUp } from 'lucide-react';
import { BUILTIN_EXERCISES } from './data/exercises';
import { useStored } from './storage';
import { DEFAULT_SETTINGS, StoreContext, type ActiveWorkout, type Store } from './store';
import type { Exercise, RoutineDay, Settings, WeighIn, WorkoutLog } from './types';
import Today from './screens/Today';
import WorkoutLogger from './screens/WorkoutLogger';
import Routines from './screens/Routines';
import CoverageScreen from './screens/Coverage';
// charts library is big; only load it when the Progress tab opens
const loadProgress = () => import('./screens/Progress');
const Progress = lazy(() =>
  loadProgress().then((m) => (sessionStorage.removeItem('chunk-reload'), m)).catch(() => {
    // after a new deploy the old chunk is gone: reload once to get the new one
    if (navigator.onLine && !sessionStorage.getItem('chunk-reload')) {
      sessionStorage.setItem('chunk-reload', '1');
      location.reload();
    }
    return { default: () => <p className="muted center">Charts need an internet connection the first time. Try again when you're online.</p> };
  }),
);
// fetch it in the background so it's cached for offline use
if (import.meta.env.PROD) setTimeout(() => loadProgress().catch(() => {}), 4000);
import Onboarding from './screens/Onboarding';
import Library from './screens/Library';
import Calisthenics from './screens/Calisthenics';
import CalSessionScreen from './screens/CalSession';
import type { CalLog, CalSession } from './data/calisthenics';
import type { StretchLog } from './data/stretches';
import StretchSession from './screens/StretchSession';

const TABS = [
  { id: 'today', label: 'Home', Icon: House },
  { id: 'body', label: 'Body', Icon: PersonStanding },
  { id: 'moves', label: 'Exercises', Icon: BookOpen },
  { id: 'cali', label: 'Calisthenics', Icon: BicepsFlexed },
  { id: 'progress', label: 'Progress', Icon: TrendingUp },
  { id: 'plan', label: 'Plan', Icon: ClipboardList },
] as const;
type Tab = (typeof TABS)[number]['id'];

const tabFromHash = (): Tab => {
  const h = location.hash.slice(1);
  return TABS.some((t) => t.id === h) ? (h as Tab) : 'today';
};

/** Older versions put emoji in front of workout names. */
const EMOJI_PREFIX = /^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u;

export default function App() {
  // The tab lives in the URL hash, so the browser's Back button works and tabs can be bookmarked.
  const [tab, setTab] = useState<Tab>(tabFromHash);
  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  const [customExercises, setCustomExercises] = useStored<Exercise[]>('customExercises', []);
  const [routine, setRoutine] = useStored<RoutineDay[]>('routine', []);
  const [logs, setLogs] = useStored<WorkoutLog[]>('logs', []);
  const [storedSettings, setSettings] = useStored<Settings>('settings', DEFAULT_SETTINGS);
  // fields added in later versions get their defaults
  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...storedSettings }), [storedSettings]);
  const [active, setActive] = useStored<ActiveWorkout | null>('active', null);
  const [calLogs, setCalLogs] = useStored<CalLog[]>('calLogs', []);
  const [calActive, setCalActive] = useStored<CalSession | null>('calActive', null);
  const [stretchLogs, setStretchLogs] = useStored<StretchLog[]>('stretchLogs', []);
  const [bodyweight, setBodyweight] = useStored<WeighIn[]>('bodyweight', []);
  // a stretch routine is a few minutes: not worth resuming after a reload
  const [stretching, setStretching] = useState<string | null>(null);

  // Theme: follow the phone's setting unless the user picked one.
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const t = settings.theme ?? 'system';
      document.documentElement.dataset.theme = t === 'system' ? (mq.matches ? 'light' : 'dark') : t;
      // phone status bar / browser chrome matches the page
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [settings.theme]);

  useEffect(() => {
    if (routine.some((d) => EMOJI_PREFIX.test(d.name)))
      setRoutine((r) => r.map((d) => ({ ...d, name: d.name.replace(EMOJI_PREFIX, '') })));
  }, [routine, setRoutine]);

  const exercises = useMemo(() => [...BUILTIN_EXERCISES, ...customExercises], [customExercises]);

  const store: Store = {
    exercises,
    customExercises,
    setCustomExercises,
    routine,
    setRoutine,
    logs,
    setLogs,
    settings,
    setSettings,
    active,
    setActive,
    calLogs,
    setCalLogs,
    calActive,
    setCalActive,
    stretchLogs,
    setStretchLogs,
    bodyweight,
    setBodyweight,
    startStretch: setStretching,
  };

  const go = (t: Tab) => {
    if (t === tab) return;
    location.hash = t === 'today' ? '' : t;
    setTab(t);
    window.scrollTo(0, 0);
  };

  let content;
  if (active) content = <WorkoutLogger onDone={() => go('today')} />;
  else if (calActive) content = <CalSessionScreen onDone={() => go('cali')} />;
  else if (stretching) content = <StretchSession routineId={stretching} onDone={() => setStretching(null)} />;
  else if (routine.length === 0) content = <Onboarding onDone={(custom) => go(custom ? 'plan' : 'today')} />;
  else
    content = (
      <>
        {tab === 'today' && <Today goToBody={() => go('body')} />}
        {tab === 'body' && <CoverageScreen />}
        {tab === 'moves' && <Library />}
        {tab === 'cali' && <Calisthenics />}
        {tab === 'progress' && <Progress />}
        {tab === 'plan' && <Routines onRestart={() => setRoutine(() => [])} />}
      </>
    );

  return (
    <StoreContext.Provider value={store}>
      <main className="app"><Suspense fallback={null}>{content}</Suspense></main>
      {!active && !calActive && !stretching && routine.length > 0 && (
        <nav className="tabbar" aria-label="Main">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              className={tab === id ? 'active' : ''}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => go(id)}
            >
              <span className="tab-icon">
                <Icon size={24} strokeWidth={tab === id ? 2.5 : 2} />
              </span>
              {label}
            </button>
          ))}
        </nav>
      )}
    </StoreContext.Provider>
  );
}
