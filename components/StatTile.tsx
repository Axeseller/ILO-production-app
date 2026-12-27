import { StyleSheet, View } from 'react-native';

import { Text } from './Text';
import { colors, radius, spacing } from '@/theme/tokens';

const TICKS = 18;

interface StatTileProps {
  label: string;
  value: string;
  /** How full the bar is, 0 to 1. */
  share: number;
}

export function StatTile({ label, value, share }: StatTileProps) {
  const lit = Math.min(TICKS, Math.ceil(share * TICKS));
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text variant="caption">{label}</Text>
      <Text variant="h2">{value}</Text>
      <View style={styles.ticks}>
        {Array.from({ length: TICKS }, (_, index) => (
          <View key={index} style={[styles.tick, index < lit && styles.lit]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, gap: spacing[2] },
  ticks: { flexDirection: 'row', justifyContent: 'space-between', height: spacing[6], marginTop: spacing[1] },
  tick: { width: 3, borderRadius: radius.full, backgroundColor: colors.raised2 },
  lit: { backgroundColor: colors.ember },
});
