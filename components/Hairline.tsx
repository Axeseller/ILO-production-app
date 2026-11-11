import { StyleSheet, View } from 'react-native';

import { colors, layout } from '@/theme/tokens';

interface HairlineProps {
  /** "section" adds section padding above and below; "row" is a bare divider. */
  variant?: 'section' | 'row';
}

export function Hairline({ variant = 'section' }: HairlineProps) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.rule, variant === 'section' && styles.section]}
    />
  );
}

const styles = StyleSheet.create({
  rule: { height: layout.hairlineWidth, backgroundColor: colors.hairline },
  section: { marginVertical: layout.sectionPadding },
});
