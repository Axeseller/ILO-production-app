import { StyleSheet, View } from 'react-native';

import { FocusablePressable } from './FocusablePressable';
import { Text } from './Text';
import { colors, layout, radius, spacing } from '@/theme/tokens';

interface SegmentedProps<T extends string | number> {
  options: readonly { value: T; label: string; accessibilityLabel?: string }[];
  /** Null while unknown. */
  value: T | null;
  onChange: (value: T) => void;
}

/** One choice out of a few, in one pill. Labels wrap rather than being cut off. */
export function Segmented<T extends string | number>({ options, value, onChange }: SegmentedProps<T>) {
  return (
    <View style={styles.track} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <FocusablePressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            focusRadius={radius.full}
            onPress={() => onChange(option.value)}
            style={styles.option}
          >
            <View style={[styles.segment, selected && styles.selected]}>
              <Text variant="label" align="center" color={selected ? 'bg' : 'text'}>
                {option.label}
              </Text>
            </View>
          </FocusablePressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: spacing[1], backgroundColor: colors.raised2, borderRadius: radius.panel },
  option: { flex: 1 },
  segment: {
    flexGrow: 1,
    minHeight: layout.tapTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[2],
    // Android only rounds a fill that is there from the start, so this one always is.
    backgroundColor: colors.raised2,
    borderRadius: radius.full,
  },
  selected: { backgroundColor: colors.ember },
});
