import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppRuleList } from '@/components/AppRuleList';
import { Card } from '@/components/Card';
import { GroupList } from '@/components/GroupList';
import { ScheduleList } from '@/components/ScheduleList';
import { useTabBarSpace } from '@/components/TabBar';
import { Text } from '@/components/Text';
import { useRules } from '@/hooks/useRules';
import { colors, spacing } from '@/theme/tokens';

export default function AppsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const rules = useRules();
  const bottomSpace = useTabBarSpace();
  // Made before schedules moved into groups and apps. They still count, so they must stay in reach.
  const forAll = rules?.schedules.filter((schedule) => schedule.groupId === null && schedule.packageName === null) ?? [];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {rules && (
        <AppRuleList
          bottomSpace={bottomSpace}
          initialFilter={rules.apps.length > 0 ? 'chosen' : 'all'}
          header={
            <View style={styles.header}>
              <View style={styles.heading}>
                <Text variant="h1">{t('tabs.apps')}</Text>
                <Text variant="body">{t('setup.apps.body')}</Text>
              </View>
              {rules.groupsEnabled && <GroupList groups={rules.groups} />}
              {forAll.length > 0 && (
                <Card title={t('schedules.forAll')}>
                  <ScheduleList rules={rules} schedules={forAll} />
                </Card>
              )}
              <Text variant="h3">{t('apps.each')}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { gap: spacing[8], paddingTop: spacing[8] },
  heading: { gap: spacing[3] },
});
