import { requireNativeModule, type NativeModule } from 'expo';

import type { BlockerState, InstalledApp, PairedDevice, Rules } from './types';

export * from './types';

type BlockerEvents = { onStateChange: () => void };

interface BlockerNativeModule extends InstanceType<typeof NativeModule<BlockerEvents>> {
  getState(): Promise<BlockerState>;
  getRules(): Promise<string>;
  setRules(json: string): Promise<void>;
  listLaunchableApps(): Promise<InstalledApp[]>;
  getAppIcon(packageName: string): Promise<string | null>;
  listPairedDevices(): Promise<PairedDevice[]>;
  setDeviceAddress(address: string | null): Promise<void>;
  setPretendNear(value: boolean): Promise<void>;
  getDebugLog(): Promise<string>;
}

const native = requireNativeModule<BlockerNativeModule>('Blocker');

/** Edits rules and reads state. Blocking itself runs in Kotlin and does not need this. */
export const blocker = {
  getState: () => native.getState(),
  getRules: async () => JSON.parse(await native.getRules()) as Rules,
  setRules: (rules: Rules) => native.setRules(JSON.stringify(rules)),
  listLaunchableApps: () => native.listLaunchableApps(),
  /** PNG data URI. */
  getAppIcon: (packageName: string) => native.getAppIcon(packageName),
  /** Needs the BLUETOOTH_CONNECT permission; empty without it. */
  listPairedDevices: () => native.listPairedDevices(),
  setDeviceAddress: (address: string | null) => native.setDeviceAddress(address),
  setPretendNear: (value: boolean) => native.setPretendNear(value),
  getDebugLog: () => native.getDebugLog(),
  onStateChange: (listener: () => void) => native.addListener('onStateChange', listener),
};
