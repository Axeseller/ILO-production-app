import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { Text } from './Text';
import { updateRules } from '@/hooks/useRules';
import { scheduleRests } from '@/lib/rules';
import { dayName, formatMinutes } from '@/lib/time';
import type { Rules, Schedule } from '@/modules/blocker/src';
import { colors, layout, spacing } from '@/theme/tokens';

function setEnabled(id: string, enabled: boolean) {
  updateRules((rules) => ({
    ...rules,
    schedules: rules.schedules.map((schedule) => (schedule.id === id ? { ...schedule, enabled } : schedule)),
  }));
}

interface ScheduleListProps {
  rules: Rules;
  schedules: Schedule[];
}

export function ScheduleList({ rules, schedules }: ScheduleListProps) {
  return [...schedules]
    .sort((a, b) => a.startMin - b.startMin)
    .map((schedule) => (
      <ScheduleRow
        key={schedule.id}
        schedule={schedule}
        rests={schedule.enabled && scheduleRests(rules, schedule)}
      />
    ));
}

function ScheduleRow({ schedule, rests }: { schedule: Schedule; rests: boolean }) {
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
    <View style={styles.schedule}>
      <View style={styles.group}>
        <Text variant="label">{name}</Text>
        <Text variant="body">{`${range}\n${daysText}`}</Text>
        {rests && (
          <Text variant="caption">{t(schedule.groupId !== null ? 'schedules.groupsOff' : 'schedules.inGroup')}</Text>
        )}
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
    </View>
  );
}

const styles = StyleSheet.create({
  schedule: {
    gap: spacing[3],
    paddingTop: spacing[4],
    borderTopWidth: layout.hairlineWidth,
    borderTopColor: colors.hairline,
  },
  group: { gap: spacing[1] },
  actions: { flexDirection: 'row', alignItems: 'center', columnGap: spacing[5] },
});
