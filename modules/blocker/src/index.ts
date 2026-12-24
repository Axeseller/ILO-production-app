import { requireNativeModule, type NativeModule } from 'expo';

import type { BlockerState, InstalledApp, PairedDevice, Preferences, Rules } from './types';

export * from './types';

export type CalibrationCommand = 'start' | 'next' | 'stop';

type BlockerEvents = { onStateChange: () => void };

interface BlockerNativeModule extends InstanceType<typeof NativeModule<BlockerEvents>> {
  getPreferences(): Preferences;
  setLanguage(language: string): Promise<void>;
  finishSetup(): Promise<void>;
  getState(): Promise<BlockerState>;
  getRules(): Promise<string>;
  setRules(json: string): Promise<void>;
  listLaunchableApps(): Promise<InstalledApp[]>;
  getAppIcon(packageName: string): Promise<string | null>;
  listPairedDevices(): Promise<PairedDevice[]>;
  setDeviceAddress(address: string | null): Promise<void>;
  readRange(): Promise<void>;
  setBlockDistance(cm: number): Promise<void>;
  calibrate(command: CalibrationCommand): Promise<void>;
  setPretendNear(value: boolean): Promise<void>;
  getDebugLog(): Promise<string>;
}

const native = requireNativeModule<BlockerNativeModule>('Blocker');

/** Edits rules and reads state. Blocking itself runs in Kotlin and does not need this. */
export const blocker = {
  getPreferences: () => native.getPreferences(),
  /** Also used by the block screen. */
  setLanguage: (language: 'en' | 'es') => native.setLanguage(language),
  finishSetup: () => native.finishSetup(),
  getState: () => native.getState(),
  getRules: async () => JSON.parse(await native.getRules()) as Rules,
  setRules: (rules: Rules) => native.setRules(JSON.stringify(rules)),
  listLaunchableApps: () => native.listLaunchableApps(),
  /** PNG data URI. */
  getAppIcon: (packageName: string) => native.getAppIcon(packageName),
  /** Needs the BLUETOOTH_CONNECT permission; empty without it. */
  listPairedDevices: () => native.listPairedDevices(),
  setDeviceAddress: (address: string | null) => native.setDeviceAddress(address),
  /** Asks for a fresh distance; it arrives through onStateChange. */
  readRange: () => native.readRange(),
  /** 50 to 1000 cm. The Focus Device stores it. */
  setBlockDistance: (cm: number) => native.setBlockDistance(cm),
  /** The answer arrives as `calibration` in the state. */
  calibrate: (command: CalibrationCommand) => native.calibrate(command),
  setPretendNear: (value: boolean) => native.setPretendNear(value),
  getDebugLog: () => native.getDebugLog(),
  onStateChange: (listener: () => void) => native.addListener('onStateChange', listener),
};
