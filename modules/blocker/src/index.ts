import { requireNativeModule, type NativeModule } from 'expo';

import type { BlockerState, DnsConnectResult, InstalledApp, PairedDevice, Preferences, Rules } from './types';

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
  setLogging(value: boolean): Promise<void>;
  connectDns(server: string, code: string): Promise<DnsConnectResult>;
  disconnectDns(): Promise<boolean>;
  copyText(text: string): Promise<void>;
  getDebugLog(): Promise<string>;
  // iOS only.
  requestScreenTime(): Promise<void>;
  pickApps(): Promise<void>;
  connectDevice(): Promise<void>;
  stopAll(): Promise<void>;
  addWebsite(address: string): Promise<boolean>;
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
  /** Turning it off clears the log. */
  setLogging: (value: boolean) => native.setLogging(value),
  getDebugLog: () => native.getDebugLog(),
  connectDns: (server: string, code: string) => native.connectDns(server, code),
  /** False when the block could not be lifted; the phone then stays connected. */
  disconnectDns: () => native.disconnectDns(),
  copyText: (text: string) => native.copyText(text),
  /** iOS only. Asks for Screen Time permission. */
  requestScreenTime: () => native.requestScreenTime(),
  /** iOS only. Opens Apple's app picker. */
  pickApps: () => native.pickApps(),
  /** iOS only. Follows the Focus Device paired in iOS settings. */
  connectDevice: () => native.connectDevice(),
  /** iOS only. Lifts the block and stops following the Focus Device. */
  stopAll: () => native.stopAll(),
  /** iOS only. False when it is not a web address. */
  addWebsite: (address: string) => native.addWebsite(address),
  onStateChange: (listener: () => void) => native.addListener('onStateChange', listener),
};
