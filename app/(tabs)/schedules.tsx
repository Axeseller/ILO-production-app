import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Hairline } from '@/components/Hairline';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { updateRules, useRules } from '@/hooks/useRules';
import { dayName, formatMinutes } from '@/lib/time';
import type { Schedule } from '@/modules/blocker/src';
import { spacing } from '@/theme/tokens';

function setEnabled(id: string, enabled: boolean) {
  updateRules((rules) => ({
    ...rules,
    schedules: rules.schedules.map((schedule) => (schedule.id === id ? { ...schedule, enabled } : schedule)),
  }));
}

export default function SchedulesScreen() {
  const { t } = useTranslation();
  const rules = useRules();
  const schedules = [...(rules?.schedules ?? [])].sort((a, b) => a.startMin - b.startMin);

  return (
    <Screen inTabs>
      <View style={styles.group}>
        <Text variant="h2">{t('schedules.title')}</Text>
        <Text variant="body">{t('schedules.body')}</Text>
      </View>
      {rules && (
        <>
          {schedules.length === 0 && <Text variant="body">{t('schedules.empty')}</Text>}
          {schedules.length > 0 && rules.apps.length === 0 && <Text variant="body">{t('schedules.noApps')}</Text>}
          {schedules.map((schedule) => (
            <ScheduleRow key={schedule.id} schedule={schedule} />
          ))}
          <Button onPress={() => router.push('/schedule/new')}>{t('schedules.add')}</Button>
        </>
      )}
    </Screen>
  );
}

function ScheduleRow({ schedule }: { schedule: Schedule }) {
  const { t, i18n } = useTranslation();
  const { id, name, days, startMin, endMin, enabled } = schedule;
  const key = days.join('');
  const daysText =
    key === '1234567'
      ? t('schedules.everyDay')
      : key === '12345'
        ? t('schedules.weekdays')
        : key === '67'
          ? t('schedules.weekend')
          : days.map((day) => dayName(day, i18n.language, 'short')).join(', ');
  const range = t('schedules.range', {
    start: formatMinutes(startMin, i18n.language),
    end: formatMinutes(endMin, i18n.language),
  });

  return (
    <View style={styles.group}>
      <View style={styles.group}>
        <Text variant="h3">{name}</Text>
        <Text variant="body">{`${range}\n${daysText}`}</Text>
      </View>
      <View style={styles.actions}>
        <Button
          variant="toggle"
          pressed={enabled}
          accessibilityLabel={`${name}: ${t(enabled ? 'schedules.on' : 'schedules.off')}`}
          onPress={() => setEnabled(id, !enabled)}
        >
          {t(enabled ? 'schedules.on' : 'schedules.off')}
        </Button>
        <Button
          variant="text"
          accessibilityLabel={`${name}: ${t('schedules.edit')}`}
          onPress={() => router.push({ pathname: '/schedule/[id]', params: { id } })}
        >
          {t('schedules.edit')}
        </Button>
      </View>
      <Hairline variant="row" />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  actions: { flexDirection: 'row', alignItems: 'center', columnGap: spacing[5] },
});
