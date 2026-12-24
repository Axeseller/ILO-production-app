import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { AppsIcon, SchedulesIcon, SettingsIcon, TodayIcon } from '@/components/icons';
import { colors, fontFamily, layout } from '@/theme/tokens';

const TABS = [
  { name: 'today', Icon: TodayIcon },
  { name: 'apps', Icon: AppsIcon },
  { name: 'schedules', Icon: SchedulesIcon },
  { name: 'settings', Icon: SettingsIcon },
] as const;

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.hairline, elevation: 0 },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.text2,
        tabBarLabelStyle: { fontFamily: fontFamily.semibold },
        tabBarHideOnKeyboard: true,
      }}
    >
      {TABS.map(({ name, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: t(`tabs.${name}`),
            tabBarIcon: ({ focused }) => (
              <Icon color={focused ? colors.ember : colors.text2} size={layout.icon.tab} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
