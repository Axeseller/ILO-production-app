/** The iOS prototype's calls. Android has no `Blocker` functions by these names except the log. */
import { requireNativeModule, type NativeModule } from 'expo';

import type { LinkState } from './types';

export interface PrototypeState {
  /** Screen Time permission. */
  screenTime: boolean;
  /** Apps, categories and websites chosen in Apple's picker. */
  chosen: number;
  link: LinkState;
  distanceCm: number | null;
  blockCm: number | null;
  /** After the 30 s leave delay. */
  inRange: boolean;
  shieldOn: boolean;
  pretendNear: boolean;
}

interface PrototypeModule extends InstanceType<typeof NativeModule<{ onStateChange: () => void }>> {
  getPrototypeState(): Promise<PrototypeState>;
  requestScreenTime(): Promise<void>;
  pickApps(): Promise<void>;
  connectDevice(): Promise<void>;
  setPretendNear(value: boolean): Promise<void>;
  stopAll(): Promise<void>;
  getDebugLog(): Promise<string>;
  clearLog(): Promise<void>;
}

export const prototype = () => requireNativeModule<PrototypeModule>('Blocker');
