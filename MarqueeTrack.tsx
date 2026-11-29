import React, { useEffect, useRef } from 'react';

interface MarqueeTrackProps {
  speedPxPerSec?: number;
  className?: string;
  groupClassName?: string;
  renderGroup: (dupIdx: number) => React.ReactNode;
}

export const MarqueeTrack: React.FC<MarqueeTrackProps> = ({
  speedPxPerSec = 48,
  className = '',
  groupClassName = '',
  renderGroup,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const firstGroupRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const offsetRef = useRef(0);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const track = trackRef.current;
      const firstGroup = firstGroupRef.current;
      if (track && firstGroup && !pausedRef.current) {
        const groupWidth = firstGroup.offsetWidth;
        if (groupWidth > 0) {
          let next = offsetRef.current + speedPxPerSec * dt;
          if (next >= groupWidth) {
            next = next % groupWidth;
          }
          offsetRef.current = next;
          track.style.transform = `translate3d(${-next.toFixed(2)}px, 0, 0)`;
        }
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [speedPxPerSec]);

  return (
    <div
      ref={trackRef}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') pausedRef.current = true;
      }}
      onPointerLeave={() => {
        pausedRef.current = false;
      }}
      className={`inline-flex flex-nowrap w-max will-change-transform ${className}`}
    >
      {[0, 1, 2, 3].map((dupIdx) => (
        <div
          key={dupIdx}
          ref={dupIdx === 0 ? firstGroupRef : undefined}
          aria-hidden={dupIdx > 0}
          className={`flex items-center shrink-0 ${groupClassName}`}
        >
          {renderGroup(dupIdx)}
        </div>
      ))}
    </div>
  );
};
