import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Eyebrow } from '@/components/Eyebrow';
import { FocusDevicePanel } from '@/components/FocusDevicePanel';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useBlockerState } from '@/hooks/useBlockerState';
import { spacing } from '@/theme/tokens';

export default function SetupDeviceScreen() {
  const { t } = useTranslation();
  const { state, refresh } = useBlockerState();
  const next = () => router.push('/setup/apps');

  return (
    <Screen>
      <View style={styles.group}>
        <Eyebrow>{t('setup.step', { step: 2 })}</Eyebrow>
        <Text variant="h2">{t('setup.device.title')}</Text>
        <Text variant="body">{t('setup.device.body')}</Text>
      </View>
      {state && <FocusDevicePanel state={state} refresh={refresh} />}
      {state?.deviceAddress ? (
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
