import { useEffect, useState } from 'react';

// =====================================================
// COUNTDOWN — how long until the new year begins in Toronto. The same moment for every visitor, wherever they are.
// Used by the doors on the New Year homepage (MidnightDoors.jsx).
// =====================================================

/** Midnight in Toronto (Eastern Standard Time, UTC-5) when `year` begins, in milliseconds. */
export const midnightOf = (year) => Date.UTC(year, 0, 1, 5);

/** What is left at `now`: whole seconds and their parts; `over` once the year has begun. */
export function timeLeft(year, now = Date.now()) {
  const total = Math.max(0, Math.ceil((midnightOf(year) - now) / 1000));
  return {
    total,
    over: total === 0,
    days: Math.floor(total / 86400),
    hours: Math.floor(total / 3600) % 24,
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
  };
}

export const two = (n) => String(n).padStart(2, '0');

const some = (n, name) => `${n} ${name}${n === 1 ? '' : 's'}`;
/** "3 days, 4 hours and 12 minutes" */
export function inWords({ total, days, hours, minutes }) {
  if (total < 60) return some(total, 'second');
  const parts = [[days, 'day'], [hours, 'hour'], [minutes, 'minute']].filter(([n]) => n).map(([n, name]) => some(n, name));
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
}

/** The time left, renewed at every full second (`each`: 1) or every full minute (60), as long as `on`. */
export function useTimeLeft(year, { each = 1, on = true } = {}) {
  const [left, setLeft] = useState(() => timeLeft(year));
  useEffect(() => {
    if (!on) return undefined;
    let next = 0;
    const renew = () => {
      const now = timeLeft(year);
      setLeft(now);
      if (now.over) return;
      const step = now.total <= 60 ? 1 : each; // the last minute is counted in seconds
      const rest = midnightOf(year) - Date.now();
      next = setTimeout(renew, (rest % (step * 1000) || step * 1000) + 15);
    };
    renew();
    return () => clearTimeout(next);
  }, [year, each, on]);
  return left;
}
