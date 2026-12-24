import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Eyebrow } from '@/components/Eyebrow';
import { Screen } from '@/components/Screen';
import { ServicePanel } from '@/components/ServicePanel';
import { Text } from '@/components/Text';
import { useBlockerState } from '@/hooks/useBlockerState';
import { spacing } from '@/theme/tokens';

export default function SetupServiceScreen() {
  const { t } = useTranslation();
  const { state } = useBlockerState();
  const next = () => router.push('/setup/device');

  return (
    <Screen>
      <View style={styles.group}>
        <Eyebrow>{t('setup.step', { step: 1 })}</Eyebrow>
        <Text variant="h2">{t('setup.service.title')}</Text>
        <Text variant="body">{t('setup.service.body')}</Text>
      </View>
      {state && <ServicePanel state={state} />}
      {state?.serviceRunning ? (
        <Button arrow onPress={next}>
          {t('setup.next')}
        </Button>
      ) : (
        <Button variant="text" onPress={next} style={styles.start}>
          {t('setup.later')}
        </Button>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  start: { alignSelf: 'flex-start' },
});
