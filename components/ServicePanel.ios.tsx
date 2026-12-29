import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { Text } from './Text';
import { blocker, type BlockerState } from '@/modules/blocker/src';
import { spacing } from '@/theme/tokens';

/** iOS: Screen Time permission, for as long as it is missing. */
export function ServicePanel({ state }: { state: BlockerState }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);

  if (state.serviceRunning) return <Text variant="body">{t('setup.service.done')}</Text>;

  const allow = async () => {
    setFailed(false);
    try {
      await blocker.requestScreenTime();
    } catch {
      setFailed(true);
    }
  };

  return (
    <View style={styles.group}>
      <Text variant="body">{t('setup.service.how')}</Text>
      {failed && <Text variant="body">{t('iphone.permissionFailed')}</Text>}
      <Button variant="toggle" onPress={allow}>
        {t('service.open')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({ group: { gap: spacing[3] } });
