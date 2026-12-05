import { useEffect, useState } from 'react';

/** Moves once a minute while a duty timer is on screen. */
export function useMinuteNow(running: boolean): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!running) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [running]);

  return now;
}
