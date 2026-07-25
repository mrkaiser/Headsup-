import { useEffect, useRef } from 'react';

/**
 * Drives the clock from `performance.now()` deltas inside a rAF loop rather
 * than `setInterval`, so the round length stays honest even when the browser
 * throttles timers or drops frames.
 */
export function useCountdown(running: boolean, onTick: (deltaMs: number) => void): void {
  const callback = useRef(onTick);
  callback.current = onTick;

  useEffect(() => {
    if (!running) return;

    let frame = 0;
    let previous = performance.now();

    const loop = (now: number) => {
      const delta = now - previous;
      previous = now;
      // A backgrounded tab can produce a huge first delta on return; clamping
      // keeps a stray gap from swallowing the whole round in one step.
      if (delta > 0) callback.current(Math.min(delta, 1_000));
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [running]);
}
