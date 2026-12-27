import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppIcon } from './AppIcon';
import { Button } from './Button';
import { LinkCard } from './Card';
import { Text } from './Text';
import { useRulesSummary } from '@/hooks/useRulesSummary';
import type { AppGroup } from '@/modules/blocker/src';
import { spacing } from '@/theme/tokens';

const ICONS_SHOWN = 7;

export function GroupList({ groups }: { groups: AppGroup[] }) {
  const { t } = useTranslation();
  return (
    <View style={styles.list}>
      <Text variant="h3">{t('groups.title')}</Text>
      {groups.length === 0 && <Text variant="body">{t('groups.body')}</Text>}
      {groups.map((group) => (
        <GroupPanel key={group.id} group={group} />
      ))}
      <Button variant="toggle" onPress={() => router.push('/group/new')}>
        {t('groups.add')}
      </Button>
    </View>
  );
}

function GroupPanel({ group }: { group: AppGroup }) {
  const { t } = useTranslation();
  const summary = useRulesSummary();
  const { id, name, packages } = group;
  const rest = packages.length - ICONS_SHOWN;

  return (
    <LinkCard
      title={name}
      body={packages.length === 0 ? t('groups.empty') : summary(group)}
      onPress={() => router.push({ pathname: '/group/[id]', params: { id } })}
    >
      {packages.length > 0 && (
        <View style={styles.icons}>
          {packages.slice(0, ICONS_SHOWN).map((packageName) => (
            <AppIcon key={packageName} packageName={packageName} />
          ))}
          {rest > 0 && <Text variant="label">{`+${rest}`}</Text>}
        </View>
      )}
    </LinkCard>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing[3] },
  icons: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing[2] },
});
