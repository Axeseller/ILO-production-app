import { useCallback, useEffect, useState } from 'react';
import { Platform, Share, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useBlockerState } from '@/hooks/useBlockerState';
import { blocker } from '@/modules/blocker/src';

/** For testing on a phone: stand in for the Focus Device and read the log. Not for customers. */
export default function TestingScreen() {
  const { t } = useTranslation();
  const { state, refresh } = useBlockerState();
  const [log, setLog] = useState('');

  const refreshLog = useCallback(async () => setLog(await blocker.getDebugLog()), []);
  useEffect(() => {
    refreshLog();
  }, [state, refreshLog]);

  return (
    <Screen>
      <Text variant="h2">{t('settings.test')}</Text>
      <Text variant="body">{t(state?.inRange ? 'test.near' : 'test.away')}</Text>
      <Button
        variant="toggle"
        pressed={state?.pretendNear}
        onPress={async () => {
          await blocker.setPretendNear(!state?.pretendNear);
          await refresh();
        }}
      >
        {t('test.pretend')}
      </Button>
      {Platform.OS === 'ios' ? (
        // iOS always keeps the log.
        <Button variant="toggle" onPress={async () => void (await Share.share({ message: await blocker.getDebugLog() }))}>
          {t('iphone.shareLog')}
        </Button>
      ) : (
        <>
          <Text variant="body">{t('test.logHint')}</Text>
          <Button
            variant="toggle"
            pressed={state?.logging}
            onPress={async () => {
              await blocker.setLogging(!state?.logging);
              await refresh();
            }}
          >
            {t('test.log')}
          </Button>
        </>
      )}
      {state?.logging && (
        <>
          <Text variant="caption" selectable>
            {log || t('test.emptyLog')}
          </Text>
          <Button variant="toggle" onPress={refreshLog}>
            {t('test.refresh')}
          </Button>
        </>
      )}
      <Button variant="text" onPress={() => router.back()} style={styles.start}>
        {t('test.back')}
      </Button>
    </Screen>
  );
}

const styles = StyleSheet.create({ start: { alignSelf: 'flex-start' } });
