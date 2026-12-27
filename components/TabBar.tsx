import { useEffect, useState, type ComponentProps } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import type { Tabs } from 'expo-router/js-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocusablePressable } from './FocusablePressable';
import { AppsIcon, DeviceIcon, SettingsIcon, TodayIcon } from './icons';
import { Text } from './Text';
import { colors, layout, radius, spacing } from '@/theme/tokens';

export const TABS = [
  { name: 'today', Icon: TodayIcon },
  { name: 'apps', Icon: AppsIcon },
  { name: 'device', Icon: DeviceIcon },
  { name: 'settings', Icon: SettingsIcon },
] as const;

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Space a tab screen leaves free at its end, so nothing stays hidden behind the bar. */
export function useTabBarSpace() {
  return useSafeAreaInsets().bottom + layout.tabBar.height + layout.tabBar.margin * 2;
}

function useKeyboardShown() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
}

/** Floats over the screen. Only the open tab shows its name. */
export function TabBar({ state, navigateToTab }: TabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  if (useKeyboardShown()) return null;
  const open = state.routes[state.index]?.name;

  return (
    <View style={[styles.area, { height: space }]} pointerEvents="box-none">
      <LinearGradient
        colors={[colors.bgClear, colors.bg]}
        locations={[0, 0.7]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={[styles.bar, { bottom: insets.bottom + layout.tabBar.margin }]} accessibilityRole="tablist">
        {TABS.map(({ name, Icon }) => {
          const selected = open === name;
          const key = state.routes.find((route) => route.name === name)?.key;
          return (
            <View key={name} style={selected ? styles.wide : styles.narrow}>
              <FocusablePressable
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={t(`tabs.${name}`)}
                focusRadius={radius.full}
                onPress={() => key && navigateToTab(key)}
              >
                <View style={[styles.tab, selected && styles.selected]}>
                  <Icon color={selected ? colors.ember : colors.text2} size={layout.icon.tab} />
                  {selected && (
                    <Text variant="label" numberOfLines={1} style={styles.label}>
                      {t(`tabs.${name}`)}
                    </Text>
                  )}
                </View>
              </FocusablePressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const PADDING = spacing[2];

const styles = StyleSheet.create({
  area: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: {
    position: 'absolute',
    left: layout.tabBar.margin,
    right: layout.tabBar.margin,
    flexDirection: 'row',
    height: layout.tabBar.height,
    padding: PADDING,
    backgroundColor: colors.raised,
    borderWidth: layout.hairlineWidth,
    borderColor: colors.hairline,
    borderRadius: radius.full,
  },
  wide: { flex: 2.2 },
  narrow: { flex: 1 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    height: layout.tabBar.height - 2 * PADDING - 2 * layout.hairlineWidth,
    paddingHorizontal: spacing[2],
    // Android only rounds a fill that is there from the start, so this one always is.
    backgroundColor: colors.raised,
    borderRadius: radius.full,
  },
  selected: { backgroundColor: colors.raised2 },
  label: { flexShrink: 1 },
});
