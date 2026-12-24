import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBrowser } from '@/components/AppBrowser';
import { Text } from '@/components/Text';
import { useRules } from '@/hooks/useRules';
import { colors, spacing } from '@/theme/tokens';

export default function AppsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const rules = useRules();

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {rules && (
        <AppBrowser
          initialFilter={rules.apps.length > 0 ? 'blocked' : 'all'}
          header={
            <View style={styles.heading}>
              <Text variant="h2">{t('apps.title')}</Text>
              <Text variant="body">{t('setup.apps.body')}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  heading: { gap: spacing[3], paddingTop: spacing[8] },
});
