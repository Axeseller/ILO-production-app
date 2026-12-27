export type BlockMode = 'near' | 'always';
export type AppVerdict = 'open' | 'gated' | 'locked';
export type LockReason = 'focus_device' | 'schedule' | 'limit' | 'none';

export interface AppRule {
  packageName: string;
  /** near: blocked only near the Focus Device. always: also asks for a pass away from it. */
  mode: BlockMode;
  /** Defaults to 4 opens of 15 minutes. */
  limit?: Limit;
}

/** How an `always` app opens away from the Focus Device. */
export interface Limit {
  opensPerDay: number;
  /** Length of one open. */
  minutes: number;
}

/** While groups are on, its rules replace those of the apps in it. An app is in one group at most. */
export interface AppGroup {
  id: string;
  name: string;
  packages: string[];
  mode: BlockMode;
  limit: Limit;
  /** True: the apps use up one daily number together. False: each app has its own. */
  sharedOpens: boolean;
}

export interface Schedule {
  id: string;
  name: string;
  /** ISO weekdays, 1 = Monday … 7 = Sunday. An overnight window belongs to its start day. */
  days: number[];
  /** Minutes from local midnight. */
  startMin: number;
  /** Exclusive. endMin <= startMin runs into the next day. */
  endMin: number;
  enabled: boolean;
  /** Closes only this group. */
  groupId?: string | null;
  /** Closes only this app. With neither, every chosen app. */
  packageName?: string | null;
}

export interface Pass {
  packageName: string;
  startedAtMs: number;
  endsAtMs: number;
}

/** A pass that was started. Kept for the day, also after a lock ended the pass itself. */
export interface Open {
  packageName: string;
  atMs: number;
}

export interface Rules {
  apps: AppRule[];
  schedules: Schedule[];
  groups?: AppGroup[];
  /** On unless false. */
  groupsEnabled?: boolean;
}

export interface EngineInput {
  nowMs: number;
  /** IANA id. */
  timeZone: string;
  /** After the app-side 30 s leave delay. */
  inRange: boolean;
  passes: Pass[];
  rules: Rules;
  opens?: Open[];
}

export interface Decision {
  verdict: AppVerdict;
  reason: LockReason;
  /** Next time the clock alone changes this decision. Null while the Focus Device holds the lock. */
  nextChangeAtMs: number | null;
  passEndsAtMs: number | null;
  /** Opens left today. Only when gated, or closed by the limit. */
  opensLeft: number | null;
  /** How long an open would last. Only when gated. */
  openMinutes: number | null;
}
