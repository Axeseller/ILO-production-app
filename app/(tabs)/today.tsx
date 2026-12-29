import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/AppIcon';
import { Button } from '@/components/Button';
import { Card, LinkCard } from '@/components/Card';
import { DeviceThumb } from '@/components/DeviceThumb';
import { PassText } from '@/components/PassText';
import { Eyebrow } from '@/components/Eyebrow';
import { Reveal } from '@/components/Reveal';
import { Screen } from '@/components/Screen';
import { ServicePanel } from '@/components/ServicePanel';
import { StatTile } from '@/components/StatTile';
import { SunriseScene } from '@/components/SunriseScene';
import { Text } from '@/components/Text';
import { useAppRules } from '@/hooks/useAppRules';
import { useBlockerState } from '@/hooks/useBlockerState';
import { useDeviceStatus } from '@/hooks/useDeviceStatus';
import { dailyOpens } from '@/lib/rules';
import { formatMoment } from '@/lib/time';
import { layout, spacing } from '@/theme/tokens';

const HERO_HEIGHT = 540;
const ICONS_SHOWN = 7;

interface HeroText {
  title: string;
  body: string;
  /** When that next changes. */
  next?: string | null;
}

export default function TodayScreen() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { state } = useBlockerState();
  const { rules, labelOf } = useAppRules();
  const deviceStatus = useDeviceStatus(state);
  const [setupOpen, setSetupOpen] = useState(false);

  // Once it runs again, the instructions have done their job.
  const running = state?.serviceRunning ?? false;
  useEffect(() => {
    if (running) setSetupOpen(false);
  }, [running]);

  const hero = (text?: HeroText) => (
    <View style={{ height: HERO_HEIGHT + insets.top }}>
      <SunriseScene height={HERO_HEIGHT + insets.top} />
      {text && (
        <View style={[styles.heroText, { paddingTop: insets.top + spacing[8] }]} accessibilityLiveRegion="polite">
          <Reveal>
            <Eyebrow>{t('tabs.today')}</Eyebrow>
          </Reveal>
          <Reveal index={1}>
            <Text variant="h1">{text.title}</Text>
          </Reveal>
          <Reveal index={2}>
            <Text variant="body" color="text">
              {[text.body, text.next].filter(Boolean).join(' ')}
            </Text>
          </Reveal>
        </View>
      )}
    </View>
  );

  if (!state || !rules) return <Screen inTabs hero={hero()}>{null}</Screen>;

  const count = rules.apps.length;
  const lock = state.lock;
  const closed = lock?.closedApps ?? 0;
  const moment = lock?.nextChangeAtMs ? formatMoment(lock.nextChangeAtMs, i18n.language) : null;
  const opens = dailyOpens(rules, state.opensToday);

  const status = (): HeroText => {
    if (!running) return { title: t('status.off.title'), body: t('status.off.body') };
    if (count === 0) return { title: t('status.noApps.title'), body: t('status.noApps.body') };
    if (lock?.reason === 'focus_device') return { title: t('status.near.title'), body: t('status.near.body') };
    if (lock?.reason === 'schedule') {
      return {
        title: t('status.schedule.title'),
        body: moment ? t('status.schedule.until', { time: moment }) : t('status.schedule.always'),
      };
    }
    if (closed > 0) {
      return {
        title: t(closed === count ? 'status.some.all' : 'status.some.title'),
        body: t('status.some.body', { count: closed }),
        next: moment && t('status.some.next', { time: moment }),
      };
    }
    return {
      title: t('status.open.title'),
      body: t('status.open.body'),
      next: moment && t('status.open.next', { time: moment }),
    };
  };

  return (
    <Screen inTabs hero={hero(status())}>
      {!running &&
        (setupOpen ? (
          <Card title={t('service.title')}>
            <ServicePanel state={state} />
          </Card>
        ) : (
          <Button onPress={() => setSetupOpen(true)}>{t('service.turnOn')}</Button>
        ))}
      {running && count === 0 && (
        <Button arrow onPress={() => router.navigate('/apps')}>
          {t('status.noApps.cta')}
        </Button>
      )}

      {state.passes.length > 0 && (
        <Card title={t('status.passes')}>
          {state.passes.map((pass) => (
            <View key={pass.packageName} style={styles.pass}>
              <AppIcon packageName={pass.packageName} />
              <View style={styles.grow}>
                <PassText
                  packageName={pass.packageName}
                  label={labelOf(pass.packageName)}
                  time={formatMoment(pass.endsAtMs, i18n.language)}
                />
              </View>
            </View>
          ))}
        </Card>
      )}

      <LinkCard
        title={t('device.title')}
        body={deviceStatus.text}
        picture={<DeviceThumb on={deviceStatus.connected} />}
        onPress={() => router.navigate('/device')}
      />

      {count > 0 && (
        <LinkCard
          title={t('status.blocked')}
          body={t('status.blockedCount', { count })}
          onPress={() => router.navigate('/apps')}
        >
          <View style={styles.icons}>
            {rules.apps.slice(0, ICONS_SHOWN).map((app) => (
              <AppIcon key={app.packageName} packageName={app.packageName} />
            ))}
            {count > ICONS_SHOWN && <Text variant="label">{`+${count - ICONS_SHOWN}`}</Text>}
          </View>
        </LinkCard>
      )}

      {running && count > 0 && (
        <View style={styles.stats}>
          {opens.allowed > 0 && (
            <StatTile
              label={t('status.opens')}
              value={`${opens.used} / ${opens.allowed}`}
              share={opens.used / opens.allowed}
            />
          )}
          <StatTile label={t('status.closedNow')} value={`${closed} / ${count}`} share={closed / count} />
        </View>
      )}

      {running && count > 0 && (
        <Text variant="caption" align="center">
          {t('today.leave')}
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroText: { gap: spacing[3], paddingHorizontal: spacing[5] },
  pass: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], minHeight: layout.tapTarget },
  grow: { flex: 1 },
  icons: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing[2] },
  stats: { flexDirection: 'row', gap: spacing[6], paddingHorizontal: spacing[2], paddingVertical: spacing[3] },
});
