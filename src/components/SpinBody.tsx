import { useEffect, useRef, useState, type ComponentProps } from 'react';
import BodyMap from './BodyMap';
import { facing } from '../lib/facing';

type Side = 'front' | 'back';

/**
 * The flat body figure, turned like a card: drag sideways to spin it, it squashes as it turns edge-on
 * and shows the back drawing past halfway. Lets go → settles facing front or back.
 */
export default function SpinBody({
  side,
  onSide,
  ...map
}: Omit<ComponentProps<typeof BodyMap>, 'side' | 'small'> & { side: Side; onSide: (s: Side) => void }) {
  const [yaw, setYaw] = useState(side === 'back' ? Math.PI : 0);
  const yawRef = useRef(yaw);
  const goal = useRef<number | null>(null);
  const raf = useRef(0);
  const drag = useRef<{ x: number; yaw: number; lastX: number; vel: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const set = (y: number) => {
    yawRef.current = y;
    setYaw(y);
  };

  // ease toward the goal angle
  const animate = () => {
    cancelAnimationFrame(raf.current);
    const step = () => {
      const g = goal.current;
      if (g === null) return;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const y = yawRef.current + (g - yawRef.current) * (reduce ? 1 : 0.2);
      if (Math.abs(g - y) < 0.003) {
        set(g);
        goal.current = null;
        return;
      }
      set(y);
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // the Front / Back buttons (or a tap on a hidden-side muscle) turn the figure round
  useEffect(() => {
    const now = goal.current ?? yawRef.current;
    if (facing(now) === side) return;
    const base = side === 'front' ? 0 : Math.PI;
    goal.current = base + Math.round((now - base) / (2 * Math.PI)) * 2 * Math.PI;
    animate();
  }, [side]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = facing(yaw);
  useEffect(() => {
    // while turning toward a chosen side, don't report the side we're leaving (it would cancel the turn)
    if (shown !== side && (goal.current === null || facing(goal.current) === shown)) onSide(shown);
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps

  const squash = Math.max(0.04, Math.abs(Math.cos(yaw)));
  return (
    <div
      className="spin-body"
      onPointerDown={(e) => {
        goal.current = null;
        suppressClick.current = false;
        drag.current = { x: e.clientX, yaw: yawRef.current, lastX: e.clientX, vel: 0, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        if (!d.moved && Math.abs(e.clientX - d.x) > 6) {
          d.moved = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        if (!d.moved) return;
        d.vel = (e.clientX - d.lastX) * 0.012;
        d.lastX = e.clientX;
        set(d.yaw + (e.clientX - d.x) * 0.012);
      }}
      onPointerUp={() => {
        const d = drag.current;
        drag.current = null;
        if (!d?.moved) return;
        suppressClick.current = true; // a spin is not a tap on a muscle
        // settle on the nearest side; a quick flick carries on to the next one
        goal.current = Math.round((yawRef.current + d.vel * 10) / Math.PI) * Math.PI;
        animate();
      }}
      onPointerCancel={() => (drag.current = null)}
      onClickCapture={(e) => {
        if (suppressClick.current) {
          suppressClick.current = false;
          e.stopPropagation();
        }
      }}
    >
      <div style={{ transform: `scaleX(${squash})`, filter: `brightness(${0.55 + 0.45 * squash})` }}>
        <BodyMap {...map} side={shown} />
      </div>
    </div>
  );
}
