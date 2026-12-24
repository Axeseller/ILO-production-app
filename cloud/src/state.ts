import serviceMap from '../../shared/dns/services.json';
import type { Schedule } from './types.ts';

/** What the phone reports. No app list, no names: only what is needed to decide a lock. */
export interface PhoneState {
  /** NextDNS service ids. */
  services: string[];
  schedules: Pick<Schedule, 'days' | 'startMin' | 'endMin'>[];
  timeZone: string;
  inRange: boolean;
}

const MAX_SCHEDULES = 50;
const DAY_MINUTES = 24 * 60;
// Never blocks anything outside the shared list, whatever a phone asks for.
const KNOWN = new Set(Object.keys(serviceMap));

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isIntIn = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

function isTimeZone(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Null when anything is malformed. */
export function parsePhoneState(value: unknown): PhoneState | null {
  if (!isObject(value)) return null;
  const { services, schedules, timeZone, inRange } = value;
  if (!Array.isArray(services) || !services.every((id) => typeof id === 'string' && KNOWN.has(id))) return null;
  if (!Array.isArray(schedules) || schedules.length > MAX_SCHEDULES) return null;
  if (!isTimeZone(timeZone) || typeof inRange !== 'boolean') return null;

  const parsed: PhoneState['schedules'] = [];
  for (const schedule of schedules as unknown[]) {
    if (!isObject(schedule)) return null;
    const { days, startMin, endMin } = schedule;
    if (!Array.isArray(days) || days.length > 7 || !days.every((day) => isIntIn(day, 1, 7))) return null;
    if (!isIntIn(startMin, 0, DAY_MINUTES - 1) || !isIntIn(endMin, 0, DAY_MINUTES)) return null;
    parsed.push({ days, startMin, endMin });
  }
  return { services: [...new Set(services as string[])].sort(), schedules: parsed, timeZone, inRange };
}
