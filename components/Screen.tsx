import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarSpace } from './TabBar';
import { colors, spacing } from '@/theme/tokens';

interface ScreenProps {
  children: ReactNode;
  /** Leaves room for the floating tab bar. */
  inTabs?: boolean;
  /** Fills the top from edge to edge, also behind the status bar. */
  hero?: ReactNode;
}

export function Screen({ children, inTabs = false, hero }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.screen}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: spacing[8] + (inTabs ? tabBarSpace : insets.bottom) }}
      >
        {hero}
        <View style={[styles.content, { paddingTop: hero ? spacing[4] : insets.top + spacing[8] }]}>{children}</View>
      </ScrollView>
      <LinearGradient
        colors={[colors.bg, colors.bgClear]}
        locations={[0.5, 1]}
        style={[styles.statusBar, { height: insets.top + spacing[3] }]}
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  /** Keeps the clock readable while content scrolls behind it. */
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0 },
  content: { gap: spacing[4], paddingHorizontal: spacing[5] },
});
