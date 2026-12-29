import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppIcon } from '@/components/AppIcon';
import { AppName } from '@/components/AppName';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { RulesEditor } from '@/components/RulesEditor';
import { ScheduleList } from '@/components/ScheduleList';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { useAppRules } from '@/hooks/useAppRules';
import { useBlockerState } from '@/hooks/useBlockerState';
import { updateRules } from '@/hooks/useRules';
import { changeGroup, leaveGroup, removeGroup } from '@/lib/rules';
import type { AppGroup, Rules } from '@/modules/blocker/src';
import { layout, NAME_LENGTH, spacing } from '@/theme/tokens';

export default function GroupScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { rules, labelOf } = useAppRules();

  if (!rules) return <Screen>{null}</Screen>;
  const group = rules.groups.find((other) => other.id === id);
  if (group) return <GroupEditor rules={rules} group={group} labelOf={labelOf} />;
  return (
    <Screen>
      <Text variant="body">{t('groups.missing')}</Text>
      <Button onPress={() => router.back()}>{t('groups.done')}</Button>
    </Screen>
  );
}

interface GroupEditorProps {
  rules: Rules;
  group: AppGroup;
  labelOf: (packageName: string) => string;
}

/** Every change is saved at once. */
function GroupEditor({ rules, group, labelOf }: GroupEditorProps) {
  const { t } = useTranslation();
  const { state } = useBlockerState();
  const { id, packages, mode, limit, sharedOpens } = group;
  const [name, setName] = useState(group.name);
  const change = (part: Partial<Omit<AppGroup, 'id'>>) => updateRules((current) => changeGroup(current, id, part));

  // An empty name is not kept, so a group can always be told apart.
  const rename = (next: string) => {
    setName(next);
    if (next.trim()) change({ name: next.trim() });
  };

  const remove = () =>
    Alert.alert(t('groups.deleteTitle'), t('groups.deleteBody'), [
      { text: t('groups.keep'), style: 'cancel' },
      {
        text: t('groups.delete'),
        style: 'destructive',
        onPress: () => {
          router.back();
          updateRules((current) => removeGroup(current, id));
        },
      },
    ]);

  const used = (packageName: string) => state?.opensToday[packageName] ?? 0;
  const { opensPerDay } = limit;
  const limited = mode === 'always';
  const usedTogether = packages.reduce((sum, packageName) => sum + used(packageName), 0);

  return (
    <Screen>
      <View style={styles.group}>
        <Text variant="h1">{group.name}</Text>
        {!rules.groupsEnabled && <Text variant="body">{t('groups.off')}</Text>}
        <Text variant="label">{t('groups.name')}</Text>
        <TextField
          value={name}
          onChangeText={rename}
          onEndEditing={() => setName(group.name)}
          accessibilityLabel={t('groups.name')}
          maxLength={NAME_LENGTH}
          returnKeyType="done"
        />
      </View>

      <Card title={t('groups.apps')}>
        {packages.length === 0 && <Text variant="body">{t('groups.empty')}</Text>}
        {packages.map((packageName) => (
          <View key={packageName} style={styles.app}>
            <AppIcon packageName={packageName} />
            <View style={styles.name}>
              <AppName packageName={packageName} label={labelOf(packageName)} />
              {limited && !sharedOpens && (
                <Text variant="caption">{t('rules.used', { used: used(packageName), count: opensPerDay })}</Text>
              )}
            </View>
            <Button
              variant="text"
              accessibilityLabel={`${labelOf(packageName)}: ${t('groups.takeOut')}`}
              onPress={() => updateRules((current) => leaveGroup(current, packageName))}
            >
              {t('groups.takeOut')}
            </Button>
          </View>
        ))}
        <Button variant="toggle" onPress={() => router.push({ pathname: '/group/[id]/apps', params: { id } })}>
          {t('groups.choose')}
        </Button>
      </Card>

      <RulesEditor mode={mode} limit={limit} onChange={change} />

      {limited && (
        <Card title={t('groups.sharing')}>
          <Segmented
            options={[
              { value: 'together', label: t('groups.together') },
              { value: 'apart', label: t('groups.apart') },
            ]}
            value={sharedOpens ? 'together' : 'apart'}
            onChange={(value) => change({ sharedOpens: value === 'together' })}
          />
          <Text variant="body">
            {t(sharedOpens ? 'groups.togetherBody' : 'groups.apartBody', { count: opensPerDay })}
          </Text>
          {sharedOpens && (
            <Text variant="caption">{t('rules.used', { used: usedTogether, count: opensPerDay })}</Text>
          )}
        </Card>
      )}

      <Card title={t('tabs.schedules')}>
        <Text variant="body">{t('groups.schedules')}</Text>
        <ScheduleList rules={rules} schedules={rules.schedules.filter((schedule) => schedule.groupId === id)} />
        <Button
          variant="toggle"
          onPress={() => router.push({ pathname: '/schedule/[id]', params: { id: 'new', groupId: id } })}
        >
          {t('schedules.add')}
        </Button>
      </Card>

      <View style={styles.group}>
        <Button onPress={() => router.back()}>{t('groups.done')}</Button>
        <Button variant="text" onPress={remove} style={styles.start}>
          {t('groups.delete')}
        </Button>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  app: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], minHeight: layout.tapTarget },
  name: { flex: 1 },
  start: { alignSelf: 'flex-start' },
});
