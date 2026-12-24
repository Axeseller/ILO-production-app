import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Eyebrow } from '@/components/Eyebrow';
import { Hairline } from '@/components/Hairline';
import { Screen } from '@/components/Screen';
import { ServicePanel } from '@/components/ServicePanel';
import { Text } from '@/components/Text';
import { useAppRules } from '@/hooks/useAppRules';
import { useBlockerState } from '@/hooks/useBlockerState';
import { formatMoment } from '@/lib/time';
import { spacing } from '@/theme/tokens';

export default function TodayScreen() {
  const { t, i18n } = useTranslation();
  const { state } = useBlockerState();
  const { apps, rules } = useAppRules();
  const [setupOpen, setSetupOpen] = useState(false);

  // Once it runs again, the instructions have done their job.
  const running = state?.serviceRunning ?? false;
  useEffect(() => {
    if (running) setSetupOpen(false);
  }, [running]);

  if (!state || !rules) return <Screen inTabs>{null}</Screen>;

  const count = rules.apps.length;
  const lock = state.lock;
  const moment = lock?.nextChangeAtMs ? formatMoment(lock.nextChangeAtMs, i18n.language) : null;
  const labelOf = (packageName: string) =>
    apps?.find((app) => app.packageName === packageName)?.label ?? packageName;

  const status = () => {
    if (!running) return { title: t('status.off.title'), body: t('status.off.body') };
    if (count === 0) return { title: t('status.noApps.title'), body: t('status.noApps.body') };
    if (lock?.reason === 'focus_device') return { title: t('status.near.title'), body: t('status.near.body') };
    if (lock?.reason === 'schedule') {
      return {
        title: t('status.schedule.title'),
        body: moment ? t('status.schedule.until', { time: moment }) : t('status.schedule.always'),
      };
    }
    return { title: t('status.open.title'), body: t('status.open.body') };
  };
  const { title, body } = status();
  const unlocked = running && count > 0 && lock?.reason === 'none';

  return (
    <Screen inTabs>
      <View style={styles.group} accessibilityLiveRegion="polite">
        <Eyebrow>{t('tabs.today')}</Eyebrow>
        <Text variant="h2">{title}</Text>
        <Text variant="lede">{body}</Text>
        {unlocked && moment && <Text variant="body">{t('status.open.next', { time: moment })}</Text>}
      </View>

      {!running &&
        (setupOpen ? (
          <ServicePanel state={state} />
        ) : (
          <Button onPress={() => setSetupOpen(true)}>{t('service.turnOn')}</Button>
        ))}
      {running && count === 0 && (
        <Button arrow onPress={() => router.navigate('/apps')}>
          {t('status.noApps.cta')}
        </Button>
      )}

      {state.passes.length > 0 && (
        <View style={styles.group}>
          <Text variant="h3">{t('status.passes')}</Text>
          {state.passes.map((pass) => (
            <Text key={pass.packageName} variant="body">
              {t('status.passUntil', {
                app: labelOf(pass.packageName),
                time: formatMoment(pass.endsAtMs, i18n.language),
              })}
            </Text>
          ))}
        </View>
      )}

      <Hairline variant="row" />

      <View style={styles.group}>
        <Text variant="h3">{t('device.title')}</Text>
        <Text variant="body">
          {t(`device.${state.link ?? (state.deviceAddress ? 'service_off' : 'not_chosen')}`)}
        </Text>
        {state.link !== 'connected' && running && (
          <Button variant="toggle" onPress={() => router.navigate('/settings')}>
            {t('device.open')}
          </Button>
        )}
      </View>

      {count > 0 && (
        <View style={styles.group}>
          <Text variant="h3">{t('status.blocked')}</Text>
          <Text variant="body">{t('status.blockedCount', { count })}</Text>
        </View>
      )}

      {running && count > 0 && <Text variant="caption">{t('today.leave')}</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
});
