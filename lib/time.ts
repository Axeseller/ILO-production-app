import { getCalendars } from 'expo-localization';

/** ISO weekdays, Monday first. */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

/** A day without clock changes, to carry a time of day. It is a Monday. */
const carrier = (minutes: number) => new Date(2024, 0, 1, Math.floor(minutes / 60), minutes % 60);

export const uses24Hours = () => getCalendars()[0]?.uses24hourClock ?? true;

const clock = (at: Date, language: string) =>
  at.toLocaleTimeString(language, { hour: 'numeric', minute: '2-digit', hour12: !uses24Hours() });

/** Minutes from midnight, as the phone writes times. */
export const formatMinutes = (minutes: number, language: string) => clock(carrier(minutes), language);

export const minutesToDate = carrier;
export const dateToMinutes = (at: Date) => at.getHours() * 60 + at.getMinutes();

/** Names the weekday unless the moment is today. */
export function formatMoment(ms: number, language: string) {
  const at = new Date(ms);
  const time = clock(at, language);
  if (at.toDateString() === new Date().toDateString()) return time;
  return `${at.toLocaleDateString(language, { weekday: 'long' })} ${time}`;
}

export function dayName(day: number, language: string, style: 'short' | 'long') {
  return new Date(2024, 0, day).toLocaleDateString(language, { weekday: style });
}
