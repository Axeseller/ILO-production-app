import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { Text } from './Text';
import type { BlockerState } from '@/modules/blocker/src';
import { spacing } from '@/theme/tokens';

/** How to turn the accessibility service on, for as long as it is not running. */
export function ServicePanel({ state }: { state: BlockerState }) {
  const { t } = useTranslation();
  const [greyed, setGreyed] = useState(false);

  if (state.serviceRunning) return <Text variant="body">{t('setup.service.done')}</Text>;

  return (
    <View style={styles.group}>
      <Text variant="body">{t(state.serviceEnabled ? 'service.waiting' : 'setup.service.how')}</Text>
      {state.advancedProtection && <Text variant="body">{t('setup.service.advanced')}</Text>}
      <Button variant="toggle" onPress={() => Linking.sendIntent('android.settings.ACCESSIBILITY_SETTINGS')}>
        {t('service.open')}
      </Button>
      {!state.serviceEnabled && !greyed && (
        <Button variant="text" onPress={() => setGreyed(true)} style={styles.start}>
          {t('setup.service.greyed')}
        </Button>
      )}
      {!state.serviceEnabled && greyed && (
        <>
          <Text variant="body">{t('setup.service.greyedBody')}</Text>
          <Button variant="toggle" onPress={() => Linking.openSettings()}>
            {t('setup.service.appInfo')}
          </Button>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  start: { alignSelf: 'flex-start' },
});
