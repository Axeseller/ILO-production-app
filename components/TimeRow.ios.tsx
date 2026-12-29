import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import DateTimePicker from '@react-native-community/datetimepicker';

import { Text } from './Text';
import { dateToMinutes, minutesToDate } from '@/lib/time';
import { colors, layout } from '@/theme/tokens';

interface TimeRowProps {
  label: string;
  minutes: number;
  onChange: (minutes: number) => void;
}

export function TimeRow({ label, minutes, onChange }: TimeRowProps) {
  const { i18n } = useTranslation();

  return (
    <View style={styles.time}>
      <Text variant="label">{label}</Text>
      <DateTimePicker
        mode="time"
        display="compact"
        themeVariant="dark"
        accentColor={colors.ember}
        locale={i18n.language}
        accessibilityLabel={label}
        value={minutesToDate(minutes)}
        onValueChange={(_event, picked) => onChange(dateToMinutes(picked))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  time: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: layout.tapTarget },
});
