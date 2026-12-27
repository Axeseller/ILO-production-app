import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Vibration, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Eyebrow } from '@/components/Eyebrow';
import { PhoneTurn } from '@/components/PhoneTurn';
import { Text } from '@/components/Text';
import { blocker, type BlockerState } from '@/modules/blocker/src';
import { colors, spacing } from '@/theme/tokens';

const PLACES = ['near', 'far', 'turn', 'turnAgain', 'faceDown'] as const;
const STEP_DONE_MS = 200;

/** Walks through the Focus Device's calibration. Each step waits for Ready; there is no countdown. */
export default function CalibrateScreen() {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<BlockerState | null>(null);
  const wasMeasuring = useRef(false);

  useEffect(() => {
    const refresh = async () => setState(await blocker.getState());
    refresh();
    const changes = blocker.onStateChange(refresh);
    return () => {
      changes.remove();
      blocker.calibrate('stop');
    };
  }, []);

  const connected = state?.link === 'connected';
  const run = state?.calibration ?? null;
  const phase = run?.state ?? 'intro';

  // The phone may be out of reach or face down, so it says when a measurement is over.
  useEffect(() => {
    if (wasMeasuring.current && phase !== 'measuring') Vibration.vibrate(STEP_DONE_MS);
    wasMeasuring.current = phase === 'measuring';
  }, [phase]);

  const place = PLACES[(run?.step ?? 1) - 1] ?? 'turn';
  const metres = ((run?.distanceCm ?? 0) / 100).toLocaleString(i18n.language);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Eyebrow>
        {run && phase !== 'done' && phase !== 'failed'
          ? t('calibrate.progress', { step: run.step, steps: run.steps })
          : t('device.title')}
      </Eyebrow>

      {state && !connected && (
        <>
          <Text variant="h2">{t('calibrate.disconnected.title')}</Text>
          <Text variant="body">{t('calibrate.disconnected.body')}</Text>
        </>
      )}

      {connected && (
        <View style={styles.group} accessibilityLiveRegion="polite">
          <Text variant="h2">
            {phase === 'ready' ? t(`calibrate.place.${place}.title`, { metres }) : t(`calibrate.${phase}.title`)}
          </Text>
          {run && run.why !== 'none' && <Text variant="body">{t(`calibrate.why.${run.why}`)}</Text>}
          <Text variant="body">
            {phase === 'ready' ? t(`calibrate.place.${place}.body`) : t(`calibrate.${phase}.body`)}
          </Text>
        </View>
      )}

      {connected && phase === 'ready' && place !== 'near' && place !== 'far' && <PhoneTurn key={place} turn={place} />}

      {connected && (phase === 'intro' || phase === 'failed') && (
        <Button arrow onPress={() => blocker.calibrate('start')}>
          {t(phase === 'intro' ? 'calibrate.start' : 'calibrate.again')}
        </Button>
      )}
      {connected && phase === 'ready' && (
        <Button onPress={() => blocker.calibrate('next')}>{t('calibrate.next')}</Button>
      )}
      {connected && phase === 'done' ? (
        <Button onPress={() => router.back()}>{t('calibrate.close')}</Button>
      ) : (
        <Button variant="text" onPress={() => router.back()} style={styles.start}>
          {t('calibrate.cancel')}
        </Button>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { gap: spacing[5], paddingHorizontal: spacing[5], paddingVertical: spacing[16] },
  group: { gap: spacing[3] },
  start: { alignSelf: 'flex-start' },
});
