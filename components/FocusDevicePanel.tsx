import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, PermissionsAndroid, Platform, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { Card, LinkCard } from './Card';
import { Segmented } from './Segmented';
import { Text } from './Text';
import { blocker, type BlockerState, type PairedDevice } from '@/modules/blocker/src';

const FOCUS_DEVICE_NAME = 'Focus Device';
const BLOCK_METRES = [1, 2, 3, 4, 6] as const;
const LIVE_DISTANCE_MS = 1000;

const openBluetooth = () => Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');

interface FocusDevicePanelProps {
  state: BlockerState;
  refresh: () => Promise<void>;
}

/** Connects the paired Focus Device, then shows its settings. The screen around it says how it is doing. */
export function FocusDevicePanel({ state, refresh }: FocusDevicePanelProps) {
  const { t } = useTranslation();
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
    // iOS has no list of paired devices: the app looks for the Focus Device itself.
    if (Platform.OS === 'ios') {
      await blocker.connectDevice();
      return refresh();
    }
    const answer = await PermissionsAndroid.request('android.permission.BLUETOOTH_CONNECT');
    if (answer === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return Linking.openSettings();
    if (answer === PermissionsAndroid.RESULTS.GRANTED) {
      await lookForPaired();
      await refresh();
    }
  };

  const link = state.link ?? (state.deviceAddress ? 'service_off' : 'not_chosen');
  const needsBluetooth = link === 'bluetooth_off' || link === 'not_paired' || link === 'no_range';
  // iOS cannot tell a missing pairing apart from a device out of reach.
  const searchingOnIos = Platform.OS === 'ios' && link === 'searching';
  const canFind = !paired && (!state.deviceAddress || link === 'no_permission');

  return (
    <>
      {connected && (
        <>
          <Card title={t('device.blockWithin')}>
            <Segmented
              options={BLOCK_METRES.map((value) => ({
                value,
                label: `${value} m`,
                accessibilityLabel: t('device.blockWithinMetres', { metres: value }),
              }))}
              value={state.blockCm === null ? null : state.blockCm / 100}
              onChange={(value) => blocker.setBlockDistance(value * 100)}
            />
          </Card>
          <LinkCard
            title={t('device.calibrate')}
            body={t('device.calibrateBody')}
            onPress={() => router.push('/calibrate')}
          />
        </>
      )}
      {(paired || needsBluetooth || searchingOnIos) && (
        <Card>
          {Platform.OS === 'ios' && <Text variant="body">{t('iphone.pairHow')}</Text>}
          {paired && <Text variant="body">{t(paired.length ? 'device.choose' : 'device.nonePaired')}</Text>}
          {paired?.map((device) => (
            <Button key={device.address} variant="toggle" onPress={() => chooseDevice(device.address)}>
              {`${device.name} ${device.address.slice(-5)}`}
            </Button>
          ))}
          {Platform.OS === 'android' && (
            <Button variant="toggle" onPress={openBluetooth}>
              {t('device.pair')}
            </Button>
          )}
        </Card>
      )}
      {canFind && <Button onPress={findDevice}>{t('device.find')}</Button>}
      {state.deviceAddress && (
        <Button variant="text" onPress={() => chooseDevice(null)} style={styles.start}>
          {t('device.forget')}
        </Button>
      )}
    </>
  );
}

const styles = StyleSheet.create({ start: { alignSelf: 'flex-start' } });
