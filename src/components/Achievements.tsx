import { useStore } from '../store';
import { ACHIEVEMENTS, type AchData, type Achievement } from '../lib/achievements';
import HeroIcon from './HeroIcon';

/** Everything the badges are worked out from, straight from the store. */
export function useAchData(): AchData {
  const { logs, calLogs, stretchLogs, bodyweight, exercises } = useStore();
  return { logs, calLogs, stretchLogs, bodyweight, exercises };
}

/** All badges: earned ones in colour, the rest dimmed with how far along you are. */
export function AchievementGrid() {
  const data = useAchData();
  const rows = ACHIEVEMENTS.map((a) => ({ a, ...a.check(data) }));
  const got = rows.filter((r) => r.progress >= r.total).length;
  return (
    <div className="card">
      <div className="row space">
        <h2>Achievements</h2>
        <span className="muted small">{got} of {rows.length}</span>
      </div>
      <ul className="ach-grid">
        {rows.map(({ a, progress, total }) => {
          const done = progress >= total;
          return (
            <li key={a.id} className={'ach' + (done ? ' done' : '')}>
              <span className="ach-icon"><a.Icon size={22} aria-hidden="true" /></span>
              <strong>{a.title}</strong>
              <span className="muted small">{a.desc}</span>
              {done ? (
                <span className="ach-state ok-text small">Earned</span>
              ) : total > 1 ? (
                <>
                  <div className="bar" role="progressbar" aria-label={`${a.title} progress`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={progress}>
                    <div style={{ transform: `scaleX(${progress / total})` }} />
                  </div>
                  <span className="ach-state muted small">{progress.toLocaleString()}/{total.toLocaleString()}</span>
                </>
              ) : (
                <span className="ach-state muted small">Locked</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** "Achievement unlocked" cards for a finish screen. */
export function UnlockCards({ list }: { list: Achievement[] }) {
  return (
    <>
      {list.map((a) => (
        <div key={a.id} className="card unlock-card pop" role="status">
          <HeroIcon icon={a.Icon} tone="green" />
          <div>
            <p className="eyebrow">Achievement unlocked</p>
            <h2>{a.title}</h2>
            <p className="muted small">{a.desc}</p>
          </div>
        </div>
      ))}
    </>
  );
}
