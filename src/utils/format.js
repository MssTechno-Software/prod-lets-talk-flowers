import { CURRENCY, LOCALE } from '../config.js';

const money = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY });

export const formatPrice = (value) => money.format(value);

/** YYYY-MM-DD for a date `days` from today (local time). */
export const isoDateFromToday = (days = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const formatDate = (iso) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString(LOCALE, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
    : '';

/** Canadian postal code, e.g. M5V 2T6. */
export const isPostalCode = (value) => /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(value.trim());

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
