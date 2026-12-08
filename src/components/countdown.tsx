'use client';
import { useEffect, useState } from 'react';
import { timeLeft } from '@/lib/drops';

/** A live "2h 14m" countdown. When it reaches zero it reloads the page once, so the set's new phase shows. */
export function Countdown({ until, reloadAtZero = true }: { until: string; reloadAtZero?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (reloadAtZero && t >= Date.parse(until)) { clearInterval(timer); setTimeout(() => window.location.reload(), 1500); }
    }, 1000);
    return () => clearInterval(timer);
  }, [until, reloadAtZero]);
  // Rendered on the server without a clock, so the first paint shows the date instead of a stale countdown.
  if (now === null) return <time dateTime={until}>{new Date(until).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>;
  return <time dateTime={until} className="countdown">{Date.parse(until) > now ? timeLeft(until, now) : 'Ending…'}</time>;
}
