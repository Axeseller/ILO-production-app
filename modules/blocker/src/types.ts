/** Mirrors PolicyModels.kt and cloud/src/types.ts. */
export type BlockMode = 'near' | 'always';

export interface AppRule {
  packageName: string;
  /** near: blocked only near the Focus Device. always: also asks for a pass away from it. */
  mode: BlockMode;
  limit: Limit;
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
  /** Each of these also has an AppRule, for when groups are off. */
  packages: string[];
  mode: BlockMode;
  limit: Limit;
  /** True: the apps use up one daily number together. False: each app has its own. */
  sharedOpens: boolean;
}

export interface Schedule {
  id: string;
  name: string;
  days: number[];
  startMin: number;
  endMin: number;
  enabled: boolean;
  /** Closes only this group. */
  groupId: string | null;
  /** Closes only this app. With neither, every chosen app. */
  packageName: string | null;
}

export interface Rules {
  apps: AppRule[];
  schedules: Schedule[];
  groups: AppGroup[];
  groupsEnabled: boolean;
}

/** What an app declares about itself; "other" when it says nothing. Shown in this order. */
export const appCategories = ['social', 'video', 'games', 'music', 'news', 'photos', 'productivity', 'other'] as const;
export type AppCategory = (typeof appCategories)[number];

export interface InstalledApp {
  packageName: string;
  label: string;
  category: AppCategory;
  /** Its website is blocked together with it. */
  hasWebsite: boolean;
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
  /** Android's Advanced Protection, which can turn the service off. */
  advancedProtection: boolean;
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
  /** The test log is being recorded. */
  logging: boolean;
  /** What closes the chosen apps right now. Null without chosen apps or while the service is off. */
  lock: LockStatus | null;
  /** The optional DNS layer for other browsers. Null unless connected. */
  dns: DnsStatus | null;
  /** Apps opened for a while. */
  passes: { packageName: string; endsAtMs: number }[];
  /** How often each app was opened today, by package name. */
  opensToday: Record<string, number>;
}

export interface LockStatus {
  /** Closes every chosen app. `none` when some are open, or when different things close them. */
  reason: 'focus_device' | 'schedule' | 'limit' | 'none';
  closedApps: number;
  /** When a schedule next closes or opens any app. Null near the Focus Device or when none will. */
  nextChangeAtMs: number | null;
}

export interface DnsStatus {
  /** Goes into Android's Private DNS setting. */
  hostname: string;
  /** The server has the current rules and NextDNS follows them. */
  inSync: boolean;
  /** Where Android's Private DNS points. Null while the service is off. */
  privateDns: 'off' | 'other' | 'ours' | null;
  /** This app goes through a VPN, which can keep it from reaching the server. */
  vpn: boolean;
}

export type DnsConnectResult = 'ok' | 'wrong_code' | 'too_many' | 'unreachable';

export interface Preferences {
  /** Null follows the phone. */
  language: 'en' | 'es' | null;
  setupDone: boolean;
}
