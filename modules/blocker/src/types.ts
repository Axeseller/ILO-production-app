/** Mirrors PolicyModels.kt and cloud/src/types.ts. */
export type BlockMode = 'near' | 'always';

export interface AppRule {
  packageName: string;
  /** near: blocked only near the Focus Device. always: also asks for a pass away from it. */
  mode: BlockMode;
}

export interface Schedule {
  id: string;
  name: string;
  days: number[];
  startMin: number;
  endMin: number;
  enabled: boolean;
}

export interface Rules {
  apps: AppRule[];
  schedules: Schedule[];
}

export interface InstalledApp {
  packageName: string;
  label: string;
}

export interface BlockerState {
  /** Turned on in system accessibility settings. */
  serviceEnabled: boolean;
  /** Connected and enforcing right now. */
  serviceRunning: boolean;
  /** After the 30 s leave delay. */
  inRange: boolean;
  /** Null follows the Focus Device. */
  debugInRange: boolean | null;
}
