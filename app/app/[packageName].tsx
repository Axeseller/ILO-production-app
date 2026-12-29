import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppIcon } from '@/components/AppIcon';
import { AppName } from '@/components/AppName';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { RulesEditor } from '@/components/RulesEditor';
import { ScheduleList } from '@/components/ScheduleList';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useAppRules } from '@/hooks/useAppRules';
import { useBlockerState } from '@/hooks/useBlockerState';
import { updateRules } from '@/hooks/useRules';
import { useRulesSummary } from '@/hooks/useRulesSummary';
import { activeGroup, changeApp, isSite, leaveGroup, removeApp } from '@/lib/rules';
import { spacing } from '@/theme/tokens';

/** One blocked app: its own rules, or the way to its group. Every change is saved at once. */
export default function AppScreen() {
  const { t } = useTranslation();
  const { packageName } = useLocalSearchParams<{ packageName: string }>();
  const { rules, labelOf } = useAppRules();
  const { state } = useBlockerState();
  const summary = useRulesSummary();

  const rule = rules?.apps.find((app) => app.packageName === packageName);
  if (!rules || !rule) return <Screen>{null}</Screen>;
  const group = activeGroup(rules, packageName);
  const { opensPerDay } = rule.limit;

  const remove = () => {
    router.back();
    updateRules((current) => removeApp(current, packageName));
  };

  return (
    <Screen>
      <View style={styles.group}>
        <AppIcon packageName={packageName} />
        <AppName packageName={packageName} label={labelOf(packageName)} variant="h1" />
      </View>

      {group ? (
        <Card title={t('groups.follows', { name: group.name })}>
          <Text variant="body">{summary(group)}</Text>
          <Button
            variant="toggle"
            onPress={() => router.push({ pathname: '/group/[id]', params: { id: group.id } })}
          >
            {t('groups.open', { name: group.name })}
          </Button>
          <Text variant="body">{t('groups.ownRules')}</Text>
          <Button variant="toggle" onPress={() => updateRules((current) => leaveGroup(current, packageName))}>
            {t('groups.takeOut')}
          </Button>
        </Card>
      ) : (
        <>
          {isSite(packageName) ? (
            <Text variant="body">{t('iphone.siteNearOnly')}</Text>
          ) : (
            <RulesEditor
              mode={rule.mode}
              limit={rule.limit}
              onChange={(change) => updateRules((current) => changeApp(current, packageName, change))}
            />
          )}
          {rule.mode === 'always' && (
            <Text variant="caption">
              {t('rules.used', { used: state?.opensToday[packageName] ?? 0, count: opensPerDay })}
            </Text>
          )}
          <Card title={t('tabs.schedules')}>
            <Text variant="body">{t('apps.schedules')}</Text>
            <ScheduleList
              rules={rules}
              schedules={rules.schedules.filter((schedule) => schedule.packageName === packageName)}
            />
            <Button
              variant="toggle"
              onPress={() => router.push({ pathname: '/schedule/[id]', params: { id: 'new', packageName } })}
            >
              {t('schedules.add')}
            </Button>
          </Card>
        </>
      )}

      <View style={styles.group}>
        <Button onPress={() => router.back()}>{t('groups.done')}</Button>
        <Button variant="text" onPress={remove} style={styles.start}>
          {t('apps.unblock')}
        </Button>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  start: { alignSelf: 'flex-start' },
});
