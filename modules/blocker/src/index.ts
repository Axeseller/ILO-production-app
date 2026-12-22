import { requireNativeModule, type NativeModule } from 'expo';

import type { BlockerState, InstalledApp, Rules } from './types';

export type * from './types';

type BlockerEvents = { onStateChange: () => void };

interface BlockerNativeModule extends InstanceType<typeof NativeModule<BlockerEvents>> {
  getState(): Promise<BlockerState>;
  getRules(): Promise<string>;
  setRules(json: string): Promise<void>;
  listLaunchableApps(): Promise<InstalledApp[]>;
  setDebugInRange(value: boolean | null): Promise<void>;
  getDebugLog(): Promise<string>;
}

const native = requireNativeModule<BlockerNativeModule>('Blocker');

/** Edits rules and reads state. Blocking itself runs in Kotlin and does not need this. */
export const blocker = {
  getState: () => native.getState(),
  getRules: async () => JSON.parse(await native.getRules()) as Rules,
  setRules: (rules: Rules) => native.setRules(JSON.stringify(rules)),
  listLaunchableApps: () => native.listLaunchableApps(),
  setDebugInRange: (value: boolean | null) => native.setDebugInRange(value),
  getDebugLog: () => native.getDebugLog(),
  onStateChange: (listener: () => void) => native.addListener('onStateChange', listener),
};
