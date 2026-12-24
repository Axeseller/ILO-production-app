import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, PermissionsAndroid, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { Text } from './Text';
import { blocker, type BlockerState, type PairedDevice } from '@/modules/blocker/src';
import { spacing } from '@/theme/tokens';

const FOCUS_DEVICE_NAME = 'Focus Device';
const BLOCK_METRES = [1, 2, 3, 4, 6] as const;
const LIVE_DISTANCE_MS = 1000;

const openBluetooth = () => Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');

interface FocusDevicePanelProps {
  state: BlockerState;
  refresh: () => Promise<void>;
}

/** Connects the paired Focus Device, then shows its distance and settings. */
export function FocusDevicePanel({ state, refresh }: FocusDevicePanelProps) {
  const { t, i18n } = useTranslation();
  const [paired, setPaired] = useState<PairedDevice[] | null>(null);

  const chooseDevice = useCallback(
    async (address: string | null) => {
      setPaired(null);
      await blocker.setDeviceAddress(address);
      await refresh();
    },
    [refresh],
  );

  const lookForPaired = useCallback(async () => {
    const devices = (await blocker.listPairedDevices()).filter((device) => device.name === FOCUS_DEVICE_NAME);
    // Exactly one needs no choice.
    if (devices.length === 1) await chooseDevice(devices[0]!.address);
    else setPaired(devices);
  }, [chooseDevice]);

  // Pairing happens in system settings, so look again on return.
  const pairing = paired !== null;
  useEffect(() => {
    if (!pairing) return;
    const focus = AppState.addEventListener('change', (next) => {
      if (next === 'active') lookForPaired();
    });
    return () => focus.remove();
  }, [pairing, lookForPaired]);

  // Live distance only while this screen is open; blocking itself does not need it.
  const connected = state.link === 'connected';
  useFocusEffect(
    useCallback(() => {
      if (!connected) return;
      const timer = setInterval(() => {
        if (AppState.currentState === 'active') blocker.readRange();
      }, LIVE_DISTANCE_MS);
      return () => clearInterval(timer);
    }, [connected]),
  );

  const findDevice = async () => {
    const answer = await PermissionsAndroid.request('android.permission.BLUETOOTH_CONNECT');
    if (answer === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return Linking.openSettings();
    if (answer === PermissionsAndroid.RESULTS.GRANTED) {
      await lookForPaired();
      await refresh();
    }
  };

  const metres = (cm: number) =>
    (cm / 100).toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const link = state.link ?? (state.deviceAddress ? 'service_off' : 'not_chosen');
  const needsBluetooth = link === 'bluetooth_off' || link === 'not_paired' || link === 'no_range';

  return (
    <View style={styles.group}>
      <Text variant="body">{t(`device.${link}`)}</Text>
      {connected && (
        <>
          <Text variant="body">
            {state.distanceCm === null
              ? t('device.noDistance')
              : t('device.distance', { metres: metres(state.distanceCm) })}
          </Text>
          <Text variant="label">{t('device.blockWithin')}</Text>
          <View style={styles.options}>
            {BLOCK_METRES.map((value) => (
              <Button
                key={value}
                variant="toggle"
                pressed={state.blockCm === value * 100}
                accessibilityLabel={t('device.blockWithinMetres', { metres: value })}
                onPress={() => blocker.setBlockDistance(value * 100)}
              >
                {`${value} m`}
              </Button>
            ))}
          </View>
          <Button variant="toggle" onPress={() => router.push('/calibrate')}>
            {t('device.calibrate')}
          </Button>
        </>
      )}
      {paired && (
        <>
          <Text variant="body">{t(paired.length ? 'device.choose' : 'device.nonePaired')}</Text>
          {paired.map((device) => (
            <Button key={device.address} variant="toggle" onPress={() => chooseDevice(device.address)}>
              {`${device.name} ${device.address.slice(-5)}`}
            </Button>
          ))}
        </>
      )}
      {(paired || needsBluetooth) && (
        <Button variant="toggle" onPress={openBluetooth}>
          {t('device.pair')}
        </Button>
      )}
      {!paired && (!state.deviceAddress || link === 'no_permission') && (
        <Button variant="toggle" onPress={findDevice}>
          {t('device.find')}
        </Button>
      )}
      {state.deviceAddress && (
        <Button variant="text" onPress={() => chooseDevice(null)} style={styles.start}>
          {t('device.forget')}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  start: { alignSelf: 'flex-start' },
});
