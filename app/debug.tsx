import { useCallback, useEffect, useState } from 'react';
import { AppState, FlatList, Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Eyebrow } from '@/components/Eyebrow';
import { Hairline } from '@/components/Hairline';
import { Text } from '@/components/Text';
import { blocker, type BlockerState, type BlockMode, type InstalledApp, type Rules } from '@/modules/blocker/src';
import { colors, spacing } from '@/theme/tokens';

const RANGES = [
  { key: 'on', value: true },
  { key: 'off', value: false },
  { key: 'hardware', value: null },
] as const;

const MODES = [
  { key: 'off', value: undefined },
  { key: 'near', value: 'near' },
  { key: 'always', value: 'always' },
] as const;

/** Gate A controls. Replaced by the real Apps and Settings screens in M5. */
export default function DebugScreen() {
  const { t } = useTranslation();
  const [state, setState] = useState<BlockerState | null>(null);
  const [rules, setRules] = useState<Rules | null>(null);
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [log, setLog] = useState('');

  const refresh = useCallback(async () => {
    setState(await blocker.getState());
    setLog(await blocker.getDebugLog());
  }, []);

  useEffect(() => {
    refresh();
    blocker.getRules().then(setRules);
    blocker.listLaunchableApps().then(setApps);
    const changes = blocker.onStateChange(refresh);
    // Accessibility is switched on in system settings, so check again on return.
    const focus = AppState.addEventListener('change', (next) => {
      if (next === 'active') refresh();
    });
    return () => {
      changes.remove();
      focus.remove();
    };
  }, [refresh]);

  const setRange = async (value: boolean | null) => {
    await blocker.setDebugInRange(value);
    await refresh();
  };

  const setMode = async (packageName: string, mode: BlockMode | undefined) => {
    if (!rules) return;
    const others = rules.apps.filter((app) => app.packageName !== packageName);
    const next = { ...rules, apps: mode ? [...others, { packageName, mode }] : others };
    setRules(next);
    await blocker.setRules(next);
  };

  const service = !state?.serviceEnabled ? 'off' : state.serviceRunning ? 'running' : 'waiting';

  const header = (
    <View style={styles.header}>
      <View style={styles.group}>
        <Eyebrow>{t('debug.eyebrow')}</Eyebrow>
        <Text variant="h2">{t('debug.title')}</Text>
      </View>
      <View style={styles.group}>
        <Text variant="h3">{t('debug.service.title')}</Text>
        <Text variant="body">{t(`debug.service.${service}`)}</Text>
        <Button variant="toggle" onPress={() => Linking.sendIntent('android.settings.ACCESSIBILITY_SETTINGS')}>
          {t('debug.service.open')}
        </Button>
      </View>
      <View style={styles.group}>
        <Text variant="h3">{t('debug.range.title')}</Text>
        <Text variant="body">{t(state?.inRange ? 'debug.range.near' : 'debug.range.away')}</Text>
        <View style={styles.options}>
          {RANGES.map(({ key, value }) => (
            <Button key={key} variant="toggle" pressed={state?.debugInRange === value} onPress={() => setRange(value)}>
              {t(`debug.range.${key}`)}
            </Button>
          ))}
        </View>
      </View>
      <View style={styles.group}>
        <Text variant="h3">{t('debug.log.title')}</Text>
        <Text variant="caption" numberOfLines={12} selectable>
          {log || t('debug.log.empty')}
        </Text>
        <Button variant="toggle" onPress={refresh}>
          {t('debug.log.refresh')}
        </Button>
      </View>
      <View style={styles.group}>
        <Text variant="h3">{t('debug.apps.title')}</Text>
        <Text variant="body">{t('debug.apps.body')}</Text>
      </View>
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={rules ? apps : []}
      keyExtractor={(app) => app.packageName}
      ListHeaderComponent={header}
      ItemSeparatorComponent={RowDivider}
      renderItem={({ item }) => {
        const mode = rules?.apps.find((app) => app.packageName === item.packageName)?.mode;
        return (
          <View style={styles.row}>
            <Text variant="label">{item.label}</Text>
            <View style={styles.options}>
              {MODES.map(({ key, value }) => (
                <Button
                  key={key}
                  variant="toggle"
                  pressed={mode === value}
                  accessibilityLabel={`${item.label}: ${t(`debug.apps.${key}`)}`}
                  onPress={() => setMode(item.packageName, value)}
                >
                  {t(`debug.apps.${key}`)}
                </Button>
              ))}
            </View>
          </View>
        );
      }}
    />
  );
}

function RowDivider() {
  return <Hairline variant="row" />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: spacing[5], paddingTop: spacing[16], paddingBottom: spacing[16] },
  header: { gap: spacing[8], paddingBottom: spacing[4] },
  group: { gap: spacing[3] },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  row: { gap: spacing[3], paddingVertical: spacing[4] },
});
