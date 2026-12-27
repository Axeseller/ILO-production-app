import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChevronIcon } from './icons';
import { FocusablePressable } from './FocusablePressable';
import { Text } from './Text';
import { colors, radius, spacing } from '@/theme/tokens';

/** A raised, rounded block. The title names what is inside. */
export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      {title && <Text variant="h3">{title}</Text>}
      {children}
    </View>
  );
}

interface LinkCardProps {
  title: string;
  body?: string;
  /** Left of the text. */
  picture?: ReactNode;
  /** Under the text. */
  children?: ReactNode;
  onPress: () => void;
}

/** A card that leads somewhere. */
export function LinkCard({ title, body, picture, children, onPress }: LinkCardProps) {
  return (
    <FocusablePressable
      accessibilityRole="button"
      accessibilityLabel={body ? `${title}. ${body}` : title}
      focusRadius={radius.panel}
      onPress={onPress}
    >
      {({ pressed }) => (
        <View style={[styles.card, pressed && styles.pressed]}>
          <View style={styles.row}>
            {picture}
            <View style={styles.text}>
              <Text variant="h3">{title}</Text>
              {body && <Text variant="caption">{body}</Text>}
            </View>
            <ChevronIcon color={colors.text2} />
          </View>
          {children}
        </View>
      )}
    </FocusablePressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing[4], padding: spacing[5], backgroundColor: colors.raised, borderRadius: radius.panel },
  pressed: { backgroundColor: colors.raised2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  text: { flex: 1, gap: spacing[1] },
});
