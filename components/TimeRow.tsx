import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import { Button } from './Button';
import { Text } from './Text';
import { dateToMinutes, formatMinutes, minutesToDate, uses24Hours } from '@/lib/time';

interface TimeRowProps {
  label: string;
  minutes: number;
  onChange: (minutes: number) => void;
}

export function TimeRow({ label, minutes, onChange }: TimeRowProps) {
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
  time: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
