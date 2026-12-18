import Sheet from "./Sheet";
import { ExternalLink, Lightbulb, X } from 'lucide-react';
import { cap, useStore } from '../store';
import { emptyCoverage } from '../lib/coverage';
import { TUTORIALS, videoSearchUrl } from '../data/tutorials';
import { calExercise } from '../data/calisthenics';
import BodyMap, { Legend } from './BodyMap';
import MoveDemo from './MoveDemo';

const PRIMARY = 'var(--accent)';
const SECONDARY = '#fbbf24';

/** How to do one exercise: animation, muscles worked, steps, tip and a video link. */
export default function TutorialSheet({ exerciseId, onClose }: { exerciseId: string; onClose: () => void }) {
  const { exercises } = useStore();
  const ex = exercises.find((e) => e.id === exerciseId) ?? calExercise(exerciseId);
  if (!ex) return null;
  const how = TUTORIALS[ex.id];
  const colorOf = (m: (typeof ex.primary)[number]) =>
    ex.primary.includes(m) ? PRIMARY : ex.secondary.includes(m) ? SECONDARY : 'var(--muscle-none)';

  return (
    <Sheet top className="tutorial" label={`How to do ${ex.name}`} onClose={onClose}>
      {(close) => (<>
        <div className="row space">
          <h2 className="sheet-title">{ex.name}</h2>
          <button className="ghost small" onClick={close} aria-label="Close"><X size={22} /></button>
        </div>

        {how ? (
          <div className="demo-stage">
            <MoveDemo move={how.move} equip={how.equip} label={ex.name} muscles={ex} />
          </div>
        ) : (
          <p className="muted">Custom exercises don't have an animated guide. Try the video search below.</p>
        )}

        <div className="tutorial-muscles">
          <div className="tutorial-map">
            <BodyMap cov={emptyCoverage()} target={1} colorOf={colorOf} small />
          </div>
          <div>
            <p className="muted small">Main muscles</p>
            <p><strong>{ex.primary.map(cap).join(', ')}</strong></p>
            {ex.secondary.length > 0 && (
              <>
                <p className="muted small">Also works</p>
                <p>{ex.secondary.map(cap).join(', ')}</p>
              </>
            )}
            <Legend items={[[PRIMARY, 'Main'], [SECONDARY, 'Helper']]} />
          </div>
        </div>

        {how && (
          <>
            <ol className="steps">
              {how.steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
            <p className="tip">
              <Lightbulb size={18} aria-hidden="true" /> <span>{how.tip}</span>
            </p>
          </>
        )}

        <a className="video-link" href={videoSearchUrl(ex.name)} target="_blank" rel="noopener noreferrer">
          Watch a video <ExternalLink size={18} aria-hidden="true" />
        </a>
      </>)}
    </Sheet>
  );
}
