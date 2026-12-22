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

/** What an app declares about itself; "other" when it says nothing. Shown in this order. */
export const appCategories = ['social', 'video', 'games', 'music', 'news', 'photos', 'productivity', 'other'] as const;
export type AppCategory = (typeof appCategories)[number];

export interface InstalledApp {
  packageName: string;
  label: string;
  category: AppCategory;
}

export interface PairedDevice {
  address: string;
  name: string;
}

export type LinkState = 'not_chosen' | 'no_permission' | 'bluetooth_off' | 'not_paired' | 'searching' | 'no_range' | 'connected';

/** A guided calibration on the Focus Device. It waits in `ready` until `calibrate('next')`. */
export interface CalibrationStep {
  state: 'ready' | 'settling' | 'measuring' | 'done' | 'failed';
  /** 1 near spot, 2 far spot, 3 and 4 a quarter turn, 5 face down. */
  step: number;
  steps: number;
  distanceCm: number;
  /** Why the step is asked for again, or why it failed. */
  why: 'none' | 'moved' | 'unsettled' | 'too_close' | 'no_signal' | 'not_weaker';
}

export interface BlockerState {
  /** Turned on in system accessibility settings. */
  serviceEnabled: boolean;
  /** Connected and enforcing right now. */
  serviceRunning: boolean;
  /** After the 30 s leave delay. */
  inRange: boolean;
  /** Null while the service is not running. */
  link: LinkState | null;
  /** Measured by the Focus Device. Null without a fresh signal. */
  distanceCm: number | null;
  /** Blocking distance stored on the Focus Device. Null until it has reported. */
  blockCm: number | null;
  /** Null unless a calibration was started from this app. */
  calibration: CalibrationStep | null;
  /** The chosen Focus Device. */
  deviceAddress: string | null;
  /** Test switch: count as near whatever the Focus Device says. */
  pretendNear: boolean;
}
