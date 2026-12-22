/**
 * Policy engine. Mirrors PolicyEngine.kt in modules/blocker; both run shared/policy-cases.json.
 * Change them together.
 */
import type { Decision, EngineInput, Pass, Schedule } from './types.ts';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string) {
  let format = formatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(timeZone, format);
  }
  return format;
}

function offsetMs(epochMs: number, timeZone: string) {
  const parts: Record<string, number> = {};
  for (const { type, value } of formatter(timeZone).formatToParts(epochMs)) parts[type] = Number(value);
  const local = Date.UTC(parts.year!, parts.month! - 1, parts.day!, parts.hour!, parts.minute!, parts.second!);
  return local - Math.floor(epochMs / 1000) * 1000;
}

const floorMod = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

/** 1970-01-01 was a Thursday (4). */
const isoWeekday = (dayNumber: number) => floorMod(dayNumber + 3, 7) + 1;

function covers(schedule: Schedule, weekday: number, minute: number) {
  const { days, startMin, endMin } = schedule;
  if (startMin < endMin) return days.includes(weekday) && minute >= startMin && minute < endMin;
  const previousDay = weekday === 1 ? 7 : weekday - 1;
  return (days.includes(weekday) && minute >= startMin) || (days.includes(previousDay) && minute < endMin);
}

function scheduleLocked(schedules: Schedule[], epochMs: number, timeZone: string) {
  const local = epochMs + offsetMs(epochMs, timeZone);
  const weekday = isoWeekday(Math.floor(local / DAY_MS));
  const minute = Math.floor(floorMod(local, DAY_MS) / MINUTE_MS);
  return schedules.some((schedule) => schedule.enabled && covers(schedule, weekday, minute));
}

/** First moment after `fromMs` when the combined schedule lock turns on or off. */
function nextScheduleChange(schedules: Schedule[], fromMs: number, timeZone: string): number | null {
  const today = Math.floor((fromMs + offsetMs(fromMs, timeZone)) / DAY_MS);
  const candidates = new Set<number>();
  for (const { enabled, startMin, endMin } of schedules) {
    if (!enabled) continue;
    for (let day = today; day <= today + 8; day++) {
      for (const minute of [startMin, endMin]) {
        const local = day * DAY_MS + minute * MINUTE_MS;
        // Two guesses, so a boundary next to a clock change is not missed.
        const first = local - offsetMs(local, timeZone);
        candidates.add(first).add(local - offsetMs(first, timeZone));
      }
    }
  }
  const lockedNow = scheduleLocked(schedules, fromMs, timeZone);
  const sorted = [...candidates].filter((at) => at > fromMs).sort((a, b) => a - b);
  return sorted.find((at) => scheduleLocked(schedules, at, timeZone) !== lockedNow) ?? null;
}

/** Passes still valid. Any lock that is on now, or that a schedule started during the pass, ends it. */
export function survivingPasses({ nowMs, timeZone, inRange, passes, rules }: EngineInput): Pass[] {
  if (inRange || scheduleLocked(rules.schedules, nowMs, timeZone)) return [];
  return passes.filter(({ startedAtMs, endsAtMs }) => {
    if (nowMs < startedAtMs || nowMs >= endsAtMs) return false;
    const change = nextScheduleChange(rules.schedules, startedAtMs, timeZone);
    return change === null || change > nowMs;
  });
}

export function decide(input: EngineInput, packageName: string): Decision {
  const { nowMs, timeZone, inRange, rules } = input;
  const app = rules.apps.find((rule) => rule.packageName === packageName);
  if (!app) return { verdict: 'open', reason: 'none', nextChangeAtMs: null, passEndsAtMs: null };
  if (inRange) return { verdict: 'locked', reason: 'focus_device', nextChangeAtMs: null, passEndsAtMs: null };

  const scheduleChange = nextScheduleChange(rules.schedules, nowMs, timeZone);
  if (scheduleLocked(rules.schedules, nowMs, timeZone)) {
    return { verdict: 'locked', reason: 'schedule', nextChangeAtMs: scheduleChange, passEndsAtMs: null };
  }
  if (app.mode === 'near') {
    return { verdict: 'open', reason: 'none', nextChangeAtMs: scheduleChange, passEndsAtMs: null };
  }
  const ends = survivingPasses(input)
    .filter((pass) => pass.packageName === packageName)
    .map((pass) => pass.endsAtMs);
  if (ends.length === 0) {
    return { verdict: 'gated', reason: 'none', nextChangeAtMs: scheduleChange, passEndsAtMs: null };
  }
  const passEndsAtMs = Math.max(...ends);
  const nextChangeAtMs = scheduleChange === null ? passEndsAtMs : Math.min(passEndsAtMs, scheduleChange);
  return { verdict: 'open', reason: 'none', nextChangeAtMs, passEndsAtMs };
}
