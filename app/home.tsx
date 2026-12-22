import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, PermissionsAndroid, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppRuleRow } from '@/components/AppRuleRow';
import { Button } from '@/components/Button';
import { Eyebrow } from '@/components/Eyebrow';
import { Hairline } from '@/components/Hairline';
import { Text } from '@/components/Text';
import { useAppRules } from '@/hooks/useAppRules';
import { blocker, type BlockerState, type PairedDevice } from '@/modules/blocker/src';
import { colors, spacing } from '@/theme/tokens';

const FOCUS_DEVICE_NAME = 'Focus Device';
const BLOCK_METRES = [1, 2, 3, 4, 6] as const;
const LIVE_DISTANCE_MS = 1000;

/** Everything on one screen until the tabs arrive in M5. */
export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const { apps, rules, setMode } = useAppRules();
  const [state, setState] = useState<BlockerState | null>(null);
  const [paired, setPaired] = useState<PairedDevice[] | null>(null);
  const [log, setLog] = useState('');

  const refresh = useCallback(async () => {
    setState(await blocker.getState());
    setLog(await blocker.getDebugLog());
  }, []);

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

  const pairing = paired !== null;

  useEffect(() => {
    refresh();
    const changes = blocker.onStateChange(refresh);
    // Accessibility and pairing happen in system settings, so check again on return.
    const focus = AppState.addEventListener('change', (next) => {
      if (next !== 'active') return;
      refresh();
      if (pairing) lookForPaired();
    });
    return () => {
      changes.remove();
      focus.remove();
    };
  }, [refresh, pairing, lookForPaired]);

  const connected = state?.link === 'connected';

  // Live distance only while this screen is open; blocking itself does not need it.
  useEffect(() => {
    if (!connected) return;
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') blocker.readRange();
    }, LIVE_DISTANCE_MS);
    return () => clearInterval(timer);
  }, [connected]);

  const metres = (cm: number) =>
    (cm / 100).toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const findDevice = async () => {
    const answer = await PermissionsAndroid.request('android.permission.BLUETOOTH_CONNECT');
    if (answer === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return Linking.openSettings();
    if (answer === PermissionsAndroid.RESULTS.GRANTED) await lookForPaired();
  };

  const service = !state?.serviceEnabled ? 'off' : state.serviceRunning ? 'running' : 'waiting';
  const link = state?.link ?? (state?.deviceAddress ? 'service_off' : 'not_chosen');
  const chosen = rules?.apps.flatMap((rule) => {
    const app = apps?.find(({ packageName }) => packageName === rule.packageName);
    return app ? [{ app, mode: rule.mode }] : [];
  });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.group}>
        <Eyebrow>{t('brand.name')}</Eyebrow>
        <Text variant="h2">{t('home.title')}</Text>
      </View>

      {service !== 'running' && (
        <View style={styles.group}>
          <Text variant="h3">{t('home.service.title')}</Text>
          <Text variant="body">{t(`home.service.${service}`)}</Text>
          <Button variant="toggle" onPress={() => Linking.sendIntent('android.settings.ACCESSIBILITY_SETTINGS')}>
            {t('home.service.open')}
          </Button>
        </View>
      )}

      <View style={styles.group}>
        <Text variant="h3">{t('home.device.title')}</Text>
        <Text variant="body">{t(`home.device.${link}`)}</Text>
        {connected && (
          <>
            <Text variant="body">
              {state.distanceCm === null
                ? t('home.device.noDistance')
                : t('home.device.distance', { metres: metres(state.distanceCm) })}
            </Text>
            <Text variant="label">{t('home.device.blockWithin')}</Text>
            <View style={styles.options}>
              {BLOCK_METRES.map((value) => (
                <Button
                  key={value}
                  variant="toggle"
                  pressed={state.blockCm === value * 100}
                  accessibilityLabel={t('home.device.blockWithinMetres', { metres: value })}
                  onPress={() => blocker.setBlockDistance(value * 100)}
                >
                  {`${value} m`}
                </Button>
              ))}
            </View>
            <Button variant="toggle" onPress={() => router.push('/calibrate')}>
              {t('home.device.calibrate')}
            </Button>
          </>
        )}
        {paired && (
          <>
            <Text variant="body">{t(paired.length ? 'home.device.choose' : 'home.device.nonePaired')}</Text>
            {paired.map((device) => (
              <Button key={device.address} variant="toggle" onPress={() => chooseDevice(device.address)}>
                {`${device.name} ${device.address.slice(-5)}`}
              </Button>
            ))}
            <Button variant="toggle" onPress={() => Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS')}>
              {t('home.device.pair')}
            </Button>
          </>
        )}
        {!paired && (!state?.deviceAddress || link === 'no_permission') && (
          <Button variant="toggle" onPress={findDevice}>
            {t('home.device.find')}
          </Button>
        )}
        {state?.deviceAddress && (
          <Button variant="text" onPress={() => chooseDevice(null)} style={styles.start}>
            {t('home.device.forget')}
          </Button>
        )}
      </View>

      <View style={styles.group}>
        <Text variant="h3">{t('home.apps.title')}</Text>
        <Text variant="body">{t(chosen?.length === 0 ? 'home.apps.empty' : 'home.apps.body')}</Text>
        {chosen?.map(({ app, mode }, index) => (
          <View key={app.packageName}>
            {index > 0 && <Hairline variant="row" />}
            <AppRuleRow app={app} mode={mode} onChange={(next) => setMode(app.packageName, next)} />
          </View>
        ))}
        <Button arrow onPress={() => router.push('/apps')}>
          {t('home.apps.browse')}
        </Button>
      </View>

      <Hairline variant="row" />

      <View style={styles.group}>
        <Text variant="h3">{t('home.test.title')}</Text>
        <Text variant="body">{t(state?.inRange ? 'home.test.near' : 'home.test.away')}</Text>
        <Button
          variant="toggle"
          pressed={state?.pretendNear}
          onPress={async () => {
            await blocker.setPretendNear(!state?.pretendNear);
            await refresh();
          }}
        >
          {t('home.test.pretend')}
        </Button>
        <Text variant="caption" numberOfLines={16} selectable>
          {log || t('home.test.emptyLog')}
        </Text>
        <Button variant="toggle" onPress={refresh}>
          {t('home.test.refresh')}
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { gap: spacing[12], paddingHorizontal: spacing[5], paddingVertical: spacing[16] },
  group: { gap: spacing[3] },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  start: { alignSelf: 'flex-start' },
});
