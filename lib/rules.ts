import type { AppGroup, AppRule, Limit, Rules, Schedule } from '@/modules/blocker/src';

export const DEFAULT_LIMIT: Limit = { opensPerDay: 4, minutes: 15 };

/** What a schedule closes: one group, one app, or everything when both are null. */
export type ScheduleTarget = Pick<Schedule, 'groupId' | 'packageName'>;

/** iOS only: a typed website. It cannot be opened from the block screen, so it has no Always. */
export const isSite = (packageName: string) => packageName.startsWith('site:');

export const newId = () => Date.now().toString(36);

/** The group an app is in, also while groups are off. */
export const groupWith = (rules: Rules, packageName: string) =>
  rules.groups.find((group) => group.packages.includes(packageName));

/** The group whose rules an app follows. Mirrors groupOf in PolicyEngine.kt. */
export const activeGroup = (rules: Rules, packageName: string) =>
  rules.groupsEnabled ? groupWith(rules, packageName) : undefined;

/** Blocks an app, or changes its own rules. */
export function changeApp(rules: Rules, packageName: string, change: Partial<Omit<AppRule, 'packageName'>>): Rules {
  const known = rules.apps.some((app) => app.packageName === packageName);
  const apps = known
    ? rules.apps.map((app) => (app.packageName === packageName ? { ...app, ...change } : app))
    : [...rules.apps, { packageName, mode: 'near' as const, limit: DEFAULT_LIMIT, ...change }];
  return { ...rules, apps };
}

/** Stops blocking an app, and forgets its group and its own schedules. */
export function removeApp(rules: Rules, packageName: string): Rules {
  return {
    ...leaveGroup(rules, packageName),
    apps: rules.apps.filter((app) => app.packageName !== packageName),
    schedules: rules.schedules.filter((schedule) => schedule.packageName !== packageName),
  };
}

export const changeGroup = (rules: Rules, id: string, change: Partial<Omit<AppGroup, 'id'>>): Rules => ({
  ...rules,
  groups: rules.groups.map((group) => (group.id === id ? { ...group, ...change } : group)),
});

/** The app stays blocked, by its own rules. */
export const leaveGroup = (rules: Rules, packageName: string): Rules => ({
  ...rules,
  groups: rules.groups.map((group) =>
    group.packages.includes(packageName)
      ? { ...group, packages: group.packages.filter((other) => other !== packageName) }
      : group,
  ),
});

/** Moves an app here from any other group. One that was not blocked yet starts with the group's rules as its own. */
export function joinGroup(rules: Rules, id: string, packageName: string): Rules {
  const group = rules.groups.find((other) => other.id === id);
  if (!group) return rules;
  const known = rules.apps.some((app) => app.packageName === packageName);
  const moved = leaveGroup(known ? rules : changeApp(rules, packageName, { mode: group.mode, limit: group.limit }), packageName);
  return changeGroup(moved, id, { packages: [...group.packages.filter((other) => other !== packageName), packageName] });
}

/** Its apps stay blocked, by their own rules. */
export const removeGroup = (rules: Rules, id: string): Rules => ({
  ...rules,
  groups: rules.groups.filter((group) => group.id !== id),
  schedules: rules.schedules.filter((schedule) => schedule.groupId !== id),
});

/** Mirrors schedulesFor in PolicyEngine.kt: a schedule for a group or app rests while the other one is in charge. */
export function scheduleRests(rules: Rules, { groupId, packageName }: ScheduleTarget) {
  if (groupId !== null) return !rules.groupsEnabled;
  return packageName !== null && activeGroup(rules, packageName) !== undefined;
}

/** Opens used and allowed today over everything that is on Always. A group that shares its opens counts once. */
export function dailyOpens(rules: Rules, opensToday: Record<string, number>) {
  const shared = new Set<string>();
  let used = 0;
  let allowed = 0;
  for (const app of rules.apps) {
    const group = activeGroup(rules, app.packageName);
    const { mode, limit } = group ?? app;
    if (mode !== 'always') continue;
    used += opensToday[app.packageName] ?? 0;
    if (group?.sharedOpens) {
      if (shared.has(group.id)) continue;
      shared.add(group.id);
    }
    allowed += limit.opensPerDay;
  }
  return { used, allowed };
}
