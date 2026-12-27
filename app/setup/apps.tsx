import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppRuleList } from '@/components/AppRuleList';
import { Button } from '@/components/Button';
import { Eyebrow } from '@/components/Eyebrow';
import { Hairline } from '@/components/Hairline';
import { Text } from '@/components/Text';
import { blocker } from '@/modules/blocker/src';
import { colors, spacing } from '@/theme/tokens';

export default function SetupAppsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const finish = async () => {
    await blocker.finishSetup();
    // Back must leave the app from here, not reopen setup.
    if (router.canDismiss()) router.dismissAll();
    router.replace('/today');
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.list}>
        <AppRuleList
          initialFilter="all"
          header={
            <View style={styles.heading}>
              <Eyebrow>{t('setup.step', { step: 3 })}</Eyebrow>
              <Text variant="h2">{t('setup.apps.title')}</Text>
              <Text variant="body">{t('setup.apps.body')}</Text>
            </View>
          }
        />
      </View>
      <Hairline variant="row" />
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[4] }]}>
        <Button onPress={finish}>{t('setup.finish')}</Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { flex: 1 },
  heading: { gap: spacing[3], paddingTop: spacing[8] },
  footer: { paddingTop: spacing[4], paddingHorizontal: spacing[5] },
});
