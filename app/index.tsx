

import { View, StyleSheet, StatusBar, Platform } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Sunrise } from '@/components/Sunrise';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { blocker } from '@/modules/blocker/src';
import { colors, spacing } from '@/theme/tokens';

export default function WelcomeScreen() {
  const { t } = useTranslation();

  // iOS has only the prototype's test screen so far.
  if (Platform.OS === 'ios') return <Redirect href="/ios-test" />;
  if (blocker.getPreferences().setupDone) return <Redirect href="/today" />;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text variant="eyebrow" color="text">
          P R O J E C T N O W
        </Text>
      </View>

      <View style={styles.content}>
        <Sunrise />

        <View style={styles.message}>
          <Text variant="h1" align="center">
            {t('welcome.title')}
          </Text>

          <Text variant="h3" align="center">
            {t('welcome.subtitle')}
          </Text>

          <Text variant="body" align="center">
            {t('welcome.body')}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Button arrow onPress={() => router.push('/setup')}>
          {t('welcome.cta')}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[16],
    paddingBottom: spacing[8],
  },
  header: {
    alignItems: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing[6],
  },
  message: {
    alignItems: 'center',
    gap: spacing[3],
  },
  actions: {
    gap: spacing[2],
  },
});
