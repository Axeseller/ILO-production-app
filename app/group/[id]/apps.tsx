import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBrowser } from '@/components/AppBrowser';
import { AppIcon } from '@/components/AppIcon';
import { AppName } from '@/components/AppName';
import { Button } from '@/components/Button';
import { Hairline } from '@/components/Hairline';
import { Text } from '@/components/Text';
import { useAppRules } from '@/hooks/useAppRules';
import { updateRules } from '@/hooks/useRules';
import { groupWith, joinGroup, leaveGroup } from '@/lib/rules';
import { colors, layout, radius, spacing } from '@/theme/tokens';

/** Puts apps in a group or takes them out. */
export default function GroupAppsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { apps, rules, reload } = useAppRules();
  const group = rules?.groups.find((other) => other.id === id);
  if (!rules || !group) return <View style={styles.screen} />;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.list}>
        <AppBrowser
          onAdded={reload}
          apps={apps}
          initialFilter="all"
          isChosen={(packageName) => group.packages.includes(packageName)}
          chosenLabel={t('groups.inside')}
          noneChosen={t('groups.empty')}
          header={
            <View style={styles.heading}>
              <Text variant="h2">{group.name}</Text>
              <Text variant="body">{t('groups.chooseBody')}</Text>
            </View>
          }
          renderApp={({ packageName, label }) => {
            const current = groupWith(rules, packageName);
            const inside = current?.id === id;
            const action = t(inside ? 'groups.inside' : 'groups.putIn');
            return (
              <View style={styles.row}>
                <AppIcon packageName={packageName} />
                <View style={styles.name}>
                  <AppName packageName={packageName} label={label} />
                  {current && !inside && <Text variant="caption">{t('groups.movesFrom', { name: current.name })}</Text>}
                </View>
                <Button
                  variant="toggle"
                  pressed={inside}
                  accessibilityLabel={`${label}: ${action}`}
                  onPress={() =>
                    updateRules((latest) =>
                      inside ? leaveGroup(latest, packageName) : joinGroup(latest, id, packageName),
                    )
                  }
                >
                  {action}
                </Button>
              </View>
            );
          }}
        />
      </View>
      <Hairline variant="row" />
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[4] }]}>
        <Button onPress={() => router.back()}>{t('groups.done')}</Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { flex: 1 },
  heading: { gap: spacing[3], paddingTop: spacing[8] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: layout.tapTarget,
    padding: spacing[4],
    backgroundColor: colors.raised,
    borderRadius: radius.panel,
  },
  name: { flex: 1 },
  footer: { paddingTop: spacing[4], paddingHorizontal: spacing[5] },
});
