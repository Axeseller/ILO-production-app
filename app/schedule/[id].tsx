import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { useAppRules } from '@/hooks/useAppRules';
import { updateRules } from '@/hooks/useRules';
import { useScheduleTarget } from '@/hooks/useScheduleTarget';
import { newId, type ScheduleTarget } from '@/lib/rules';
import { dateToMinutes, dayName, formatMinutes, minutesToDate, uses24Hours, WEEKDAYS } from '@/lib/time';
import type { Schedule } from '@/modules/blocker/src';
import { layout, NAME_LENGTH, spacing } from '@/theme/tokens';

const NEW = 'new';
const blank = { name: '', days: [1, 2, 3, 4, 5], startMin: 22 * 60, endMin: 7 * 60, enabled: true };

export default function ScheduleScreen() {
  const { t } = useTranslation();
  // A new schedule for one group or one app names it here.
  const { id, groupId = null, packageName = null } = useLocalSearchParams<{
    id: string;
    groupId?: string;
    packageName?: string;
  }>();
  const { rules, labelOf } = useAppRules();
  const targetOf = useScheduleTarget(rules, labelOf);

  if (!rules) return <Screen>{null}</Screen>;
  const existing = rules.schedules.find((schedule) => schedule.id === id);
  if (existing || id === NEW) {
    const target = existing ?? { groupId, packageName };
    return <ScheduleForm existing={existing} target={target} targetText={targetOf(target)} />;
  }
  return (
    <Screen>
      <Text variant="body">{t('schedules.form.missing')}</Text>
      <Button onPress={() => router.back()}>{t('schedules.form.cancel')}</Button>
    </Screen>
  );
}

interface ScheduleFormProps {
  existing: Schedule | undefined;
  target: ScheduleTarget;
  targetText: string;
}

function ScheduleForm({ existing, target, targetText }: ScheduleFormProps) {
  const { t, i18n } = useTranslation();
  const [draft, setDraft] = useState<Omit<Schedule, 'id'>>(
    existing ?? { ...blank, groupId: target.groupId, packageName: target.packageName },
  );
  const change = (part: Partial<Schedule>) => setDraft((current) => ({ ...current, ...part }));

  const toggleDay = (day: number) =>
    change({
      days: draft.days.includes(day)
        ? draft.days.filter((other) => other !== day)
        : [...draft.days, day].sort((a, b) => a - b),
    });

  const save = () => {
    const schedule: Schedule = {
      ...draft,
      id: existing?.id ?? newId(),
      name: draft.name.trim() || t('schedules.form.defaultName'),
    };
    updateRules((rules) => ({
      ...rules,
      schedules: existing
        ? rules.schedules.map((other) => (other.id === schedule.id ? schedule : other))
        : [...rules.schedules, schedule],
    }));
    router.back();
  };

  const remove = (id: string) =>
    Alert.alert(t('schedules.form.deleteTitle'), t('schedules.form.deleteBody'), [
      { text: t('schedules.form.keep'), style: 'cancel' },
      {
        text: t('schedules.form.delete'),
        style: 'destructive',
        onPress: () => {
          router.back();
          updateRules((rules) => ({ ...rules, schedules: rules.schedules.filter((other) => other.id !== id) }));
        },
      },
    ]);

  const noDays = draft.days.length === 0;

  return (
    <Screen>
      <View style={styles.group}>
        <Text variant="h2">{t(existing ? 'schedules.form.edit' : 'schedules.form.new')}</Text>
        <Text variant="body">{targetText}</Text>
      </View>

      <View style={styles.group}>
        <Text variant="label">{t('schedules.form.name')}</Text>
        <TextField
          value={draft.name}
          onChangeText={(name) => change({ name })}
          placeholder={t('schedules.form.defaultName')}
          accessibilityLabel={t('schedules.form.name')}
          maxLength={NAME_LENGTH}
          returnKeyType="done"
        />
      </View>

      <View style={styles.group}>
        <Text variant="label">{t('schedules.form.days')}</Text>
        <View style={styles.days}>
          {WEEKDAYS.map((day) => (
            <Button
              key={day}
              variant="toggle"
              pressed={draft.days.includes(day)}
              accessibilityLabel={dayName(day, i18n.language, 'long')}
              onPress={() => toggleDay(day)}
            >
              {dayName(day, i18n.language, 'short')}
            </Button>
          ))}
        </View>
        {noDays && <Text variant="caption">{t('schedules.form.noDays')}</Text>}
      </View>

      <View style={styles.group}>
        <TimeRow label={t('schedules.form.start')} minutes={draft.startMin} onChange={(startMin) => change({ startMin })} />
        <TimeRow label={t('schedules.form.end')} minutes={draft.endMin} onChange={(endMin) => change({ endMin })} />
        {draft.endMin < draft.startMin && <Text variant="caption">{t('schedules.form.nextDay')}</Text>}
        {draft.endMin === draft.startMin && <Text variant="caption">{t('schedules.form.allDay')}</Text>}
      </View>

      <View style={styles.group}>
        <Button disabled={noDays} style={noDays && styles.disabled} onPress={save}>
          {t('schedules.form.save')}
        </Button>
        <Button variant="text" onPress={() => router.back()} style={styles.start}>
          {t('schedules.form.cancel')}
        </Button>
        {existing && (
          <Button variant="text" onPress={() => remove(existing.id)} style={styles.start}>
            {t('schedules.form.delete')}
          </Button>
        )}
      </View>
    </Screen>
  );
}

interface TimeRowProps {
  label: string;
  minutes: number;
  onChange: (minutes: number) => void;
}

function TimeRow({ label, minutes, onChange }: TimeRowProps) {
  const { t, i18n } = useTranslation();
  const time = formatMinutes(minutes, i18n.language);

  const pick = () =>
    DateTimePickerAndroid.open({
      mode: 'time',
      value: minutesToDate(minutes),
      is24Hour: uses24Hours(),
      positiveButton: { label: t('schedules.form.save') },
      negativeButton: { label: t('schedules.form.cancel') },
      onValueChange: (_event, picked) => onChange(dateToMinutes(picked)),
    });

  return (
    <View style={styles.time}>
      <Text variant="label">{label}</Text>
      <Button variant="toggle" accessibilityLabel={`${label}: ${time}`} onPress={pick}>
        {time}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  time: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  disabled: { opacity: layout.disabledOpacity },
  start: { alignSelf: 'flex-start' },
});
