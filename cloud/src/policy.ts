/**
 * Policy engine. Mirrors PolicyEngine.kt in modules/blocker; both run shared/policy-cases.json.
 * Change them together.
 */
import type { AppGroup, Decision, EngineInput, Limit, Open, Pass, Rules, Schedule } from './types.ts';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const DEFAULT_LIMIT: Limit = { opensPerDay: 4, minutes: 15 };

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

const localDay = (epochMs: number, timeZone: string) => Math.floor((epochMs + offsetMs(epochMs, timeZone)) / DAY_MS);

/** Two guesses, so a moment next to a clock change is not missed. */
function epochsAt(localMs: number, timeZone: string) {
  const first = localMs - offsetMs(localMs, timeZone);
  return [first, localMs - offsetMs(first, timeZone)];
}

function nextMidnight(fromMs: number, timeZone: string) {
  const today = localDay(fromMs, timeZone);
  const guesses = epochsAt((today + 1) * DAY_MS, timeZone);
  const after = guesses.filter((at) => localDay(at, timeZone) > today);
  return after.length > 0 ? Math.min(...after) : Math.max(...guesses);
}

/** The group whose rules an app follows. Undefined while groups are off. */
function groupOf(rules: Rules, packageName: string): AppGroup | undefined {
  if (rules.groupsEnabled === false) return undefined;
  return rules.groups?.find((group) => group.packages.includes(packageName));
}

function schedulesFor(rules: Rules, packageName: string) {
  const group = groupOf(rules, packageName);
  return rules.schedules.filter((schedule) => {
    if (schedule.groupId != null) return schedule.groupId === group?.id;
    if (schedule.packageName != null) return !group && schedule.packageName === packageName;
    return true;
  });
}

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
  const today = localDay(fromMs, timeZone);
  const candidates = new Set<number>();
  for (const { enabled, startMin, endMin } of schedules) {
    if (!enabled) continue;
    for (let day = today; day <= today + 8; day++) {
      for (const minute of [startMin, endMin]) {
        for (const at of epochsAt(day * DAY_MS + minute * MINUTE_MS, timeZone)) candidates.add(at);
      }
    }
  }
  const lockedNow = scheduleLocked(schedules, fromMs, timeZone);
  const sorted = [...candidates].filter((at) => at > fromMs).sort((a, b) => a - b);
  return sorted.find((at) => scheduleLocked(schedules, at, timeZone) !== lockedNow) ?? null;
}

/** Passes still valid. Any lock that is on now, or that a schedule started during the pass, ends it. */
export function survivingPasses({ nowMs, timeZone, inRange, passes, rules }: EngineInput): Pass[] {
  if (inRange) return [];
  return passes.filter(({ packageName, startedAtMs, endsAtMs }) => {
    if (nowMs < startedAtMs || nowMs >= endsAtMs) return false;
    const schedules = schedulesFor(rules, packageName);
    if (scheduleLocked(schedules, nowMs, timeZone)) return false;
    const change = nextScheduleChange(schedules, startedAtMs, timeZone);
    return change === null || change > nowMs;
  });
}

/** Opens that count today. Later days stay too, so moving the clock back and forth forgets nothing. */
export function opensToday({ nowMs, timeZone, opens = [] }: EngineInput): Open[] {
  const today = localDay(nowMs, timeZone);
  return opens.filter(({ atMs }) => localDay(atMs, timeZone) >= today);
}

const NOTHING = { nextChangeAtMs: null, passEndsAtMs: null, opensLeft: null, openMinutes: null };

export function decide(input: EngineInput, packageName: string): Decision {
  const { nowMs, timeZone, inRange, rules } = input;
  const app = rules.apps.find((rule) => rule.packageName === packageName);
  if (!app) return { ...NOTHING, verdict: 'open', reason: 'none' };
  if (inRange) return { ...NOTHING, verdict: 'locked', reason: 'focus_device' };

  const schedules = schedulesFor(rules, packageName);
  const scheduleChange = nextScheduleChange(schedules, nowMs, timeZone);
  const base = { ...NOTHING, nextChangeAtMs: scheduleChange };
  if (scheduleLocked(schedules, nowMs, timeZone)) return { ...base, verdict: 'locked', reason: 'schedule' };
  const group = groupOf(rules, packageName);
  if ((group ?? app).mode === 'near') return { ...base, verdict: 'open', reason: 'none' };

  const ends = survivingPasses(input)
    .filter((pass) => pass.packageName === packageName)
    .map((pass) => pass.endsAtMs);
  if (ends.length > 0) {
    const passEndsAtMs = Math.max(...ends);
    const nextChangeAtMs = Math.min(passEndsAtMs, scheduleChange ?? Infinity);
    return { ...base, verdict: 'open', reason: 'none', nextChangeAtMs, passEndsAtMs };
  }

  const { opensPerDay, minutes } = (group ?? app).limit ?? DEFAULT_LIMIT;
  const counted = group?.sharedOpens ? group.packages : [packageName];
  const used = opensToday(input).filter((open) => counted.includes(open.packageName)).length;
  const opensLeft = Math.max(0, opensPerDay - used);
  const nextChangeAtMs = Math.min(nextMidnight(nowMs, timeZone), scheduleChange ?? Infinity);
  if (opensLeft === 0) return { ...base, verdict: 'locked', reason: 'limit', nextChangeAtMs, opensLeft };
  return { ...base, verdict: 'gated', reason: 'none', nextChangeAtMs, opensLeft, openMinutes: minutes };
}
