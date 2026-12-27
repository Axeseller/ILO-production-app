import { StyleSheet, View } from 'react-native';

import { Text } from './Text';
import { colors, radius, spacing } from '@/theme/tokens';

/** A light and a line of text, such as "Connected". */
export function StatusLine({ on, text }: { on: boolean; text: string }) {
  return (
    <View style={styles.line} accessibilityLiveRegion="polite">
      <View style={[styles.ring, on && styles.ringOn]}>
        <View style={[styles.dot, on && styles.dotOn]} />
      </View>
      <Text variant="body" style={styles.text}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  ring: { padding: spacing[1], backgroundColor: colors.bg, borderRadius: radius.full },
  ringOn: { backgroundColor: colors.emberRing },
  dot: { width: spacing[2], height: spacing[2], borderRadius: radius.full, backgroundColor: colors.text3 },
  dotOn: { backgroundColor: colors.ember },
  text: { flex: 1 },
});
