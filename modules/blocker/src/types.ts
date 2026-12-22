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

export type LinkState = 'not_chosen' | 'no_permission' | 'bluetooth_off' | 'not_paired' | 'searching' | 'connected';

export interface BlockerState {
  /** Turned on in system accessibility settings. */
  serviceEnabled: boolean;
  /** Connected and enforcing right now. */
  serviceRunning: boolean;
  /** After the 30 s leave delay. */
  inRange: boolean;
  /** Null while the service is not running. */
  link: LinkState | null;
  /** The chosen Focus Device. */
  deviceAddress: string | null;
  /** Test switch: count as near whatever the Focus Device says. */
  pretendNear: boolean;
}
