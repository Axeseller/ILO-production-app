import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppIcon } from './AppIcon';
import { Button } from './Button';
import { Segmented } from './Segmented';
import { Text } from './Text';
import { useRulesSummary } from '@/hooks/useRulesSummary';
import type { AppGroup, AppRule, BlockMode, InstalledApp } from '@/modules/blocker/src';
import { colors, layout, radius, spacing } from '@/theme/tokens';

interface AppRuleRowProps {
  app: InstalledApp;
  /** Undefined when the app is not blocked. */
  rule: AppRule | undefined;
  /** The group whose rules it follows. */
  group: AppGroup | undefined;
  onMode: (mode: BlockMode) => void;
}

/** One app: a Block button, or its rules once it is blocked. */
export function AppRuleRow({ app, rule, group, onMode }: AppRuleRowProps) {
  const { t } = useTranslation();
  const summary = useRulesSummary();
  const named = (action: string) => `${app.label}: ${action}`;

  return (
    <View style={styles.row}>
      <View style={styles.heading}>
        <AppIcon packageName={app.packageName} />
        <View style={styles.name}>
          <Text variant="label" numberOfLines={2}>
            {app.label}
          </Text>
          {rule && <Text variant="caption">{group ? t('groups.follows', { name: group.name }) : summary(rule)}</Text>}
        </View>
        {!rule && (
          <Button variant="toggle" accessibilityLabel={named(t('apps.block'))} onPress={() => onMode('near')}>
            {t('apps.block')}
          </Button>
        )}
        {rule && (
          <Button
            variant="text"
            accessibilityLabel={named(t('apps.rules'))}
            onPress={() => router.push({ pathname: '/app/[packageName]', params: { packageName: app.packageName } })}
          >
            {t('apps.rules')}
          </Button>
        )}
      </View>
      {rule && !app.hasWebsite && <Text variant="caption">{t('apps.appOnly')}</Text>}
      {rule && !group && (
        <Segmented
          options={(['near', 'always'] as const).map((value) => ({
            value,
            label: t(`apps.${value}`),
            accessibilityLabel: named(t(`apps.${value}`)),
          }))}
          value={rule.mode}
          onChange={onMode}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing[3], padding: spacing[4], backgroundColor: colors.raised, borderRadius: radius.panel },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], minHeight: layout.tapTarget },
  name: { flex: 1 },
});
