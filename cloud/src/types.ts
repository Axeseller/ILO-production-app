export type BlockMode = 'near' | 'always';
export type AppVerdict = 'open' | 'gated' | 'locked';
export type LockReason = 'focus_device' | 'schedule' | 'none';

export interface AppRule {
  packageName: string;
  /** near: blocked only near the Focus Device. always: also asks for a pass away from it. */
  mode: BlockMode;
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
}

export interface Pass {
  packageName: string;
  startedAtMs: number;
  endsAtMs: number;
}

export interface Rules {
  apps: AppRule[];
  schedules: Schedule[];
}

export interface EngineInput {
  nowMs: number;
  /** IANA id. */
  timeZone: string;
  /** After the app-side 30 s leave delay. */
  inRange: boolean;
  passes: Pass[];
  rules: Rules;
}

export interface Decision {
  verdict: AppVerdict;
  reason: LockReason;
  /** Next time the clock alone changes this decision. Null while the Focus Device holds the lock. */
  nextChangeAtMs: number | null;
  passEndsAtMs: number | null;
}
