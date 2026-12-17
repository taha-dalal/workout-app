import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useBackClose } from '../lib/mobile';

const EXIT_MS = 160; // keep in sync with --t-exit

/**
 * Bottom sheet with backdrop. Slides up on open and down (faster) on close.
 * Escape and backdrop tap close it. Focus moves in on open and returns on close.
 * `children` may be a function that receives the animated `close`.
 */
export default function Sheet({
  onClose,
  label,
  className = '',
  top,
  children,
}: {
  onClose: () => void;
  label: string;
  className?: string;
  top?: boolean;
  children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const [closing, setClosing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Closing is a timer, not an animationend listener, so it always completes.
  const close = useCallback(() => {
    if (timer.current) return;
    setClosing(true);
    const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : EXIT_MS;
    timer.current = window.setTimeout(() => onCloseRef.current(), ms);
  }, []);

  useBackClose(close);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      clearTimeout(timer.current);
      prev?.focus?.();
    };
  }, [close]);

  return (
    <div className={'modal' + (top ? ' top' : '') + (closing ? ' closing' : '')} onClick={close}>
      <div
        ref={ref}
        className={'sheet ' + className}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        {typeof children === 'function' ? children(close) : children}
      </div>
    </div>
  );
}
