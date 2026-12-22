import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { colors, spacing } from '@/theme/tokens';

export default function SetupStubScreen() {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Text variant="eyebrow">{t('brand.name')}</Text>
      <Text variant="h2">{t('setup.stub.title')}</Text>
      <Text variant="body">{t('setup.stub.body')}</Text>
      <Button arrow onPress={() => router.push('/debug')}>
        {t('setup.stub.next')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[16],
    gap: spacing[4],
  },
});
