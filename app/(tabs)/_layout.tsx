import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { TabBar, TABS } from '@/components/TabBar';
import { colors } from '@/theme/tokens';

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
    >
      {TABS.map(({ name }) => (
        <Tabs.Screen key={name} name={name} options={{ title: t(`tabs.${name}`) }} />
      ))}
    </Tabs>
  );
}
