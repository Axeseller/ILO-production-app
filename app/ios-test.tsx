import { useCallback, useEffect, useState } from 'react';
import { AppState, Share } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { prototype, type PrototypeState } from '@/modules/blocker/src/ios';

/** How many of the newest log lines are drawn. Share sends all of them. */
const SHOWN_LINES = 150;

/** The iOS prototype's only screen. Not for customers. */
export default function IosTestScreen() {
  const { t } = useTranslation();
  const [state, setState] = useState<PrototypeState | null>(null);
  const [log, setLog] = useState('');
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setState(await prototype().getPrototypeState());
    setLog(await prototype().getDebugLog());
  }, []);

  useEffect(() => {
    refresh();
    const changes = prototype().addListener('onStateChange', refresh);
    const focus = AppState.addEventListener('change', (next) => {
      if (next === 'active') refresh();
    });
    // The monitor extension and the leave delay change things without an event.
    const tick = setInterval(refresh, 2000);
    return () => {
      changes.remove();
      focus.remove();
      clearInterval(tick);
    };
  }, [refresh]);

  const run = (action: () => Promise<void>) => async () => {
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    await refresh();
  };

  const metres = (cm: number | null | undefined) =>
    cm == null ? t('iosTest.unknown') : `${(cm / 100).toFixed(2)} m`;

  return (
    <Screen>
      <Text variant="h2">{t('iosTest.title')}</Text>
      {state && (
        <Card>
          <Text variant="h3">{t('iosTest.shield', { value: t(state.shieldOn ? 'iosTest.on' : 'iosTest.off') })}</Text>
          <Text variant="body">{t('iosTest.range', { value: t(state.inRange ? 'iosTest.yes' : 'iosTest.no') })}</Text>
          <Text variant="body">{t('iosTest.link', { value: state.link })}</Text>
          <Text variant="body">{t('iosTest.distance', { value: metres(state.distanceCm) })}</Text>
          <Text variant="body">{t('iosTest.blockAt', { value: metres(state.blockCm) })}</Text>
          <Text variant="body">{t('iosTest.chosen', { count: state.chosen })}</Text>
        </Card>
      )}
      {error !== '' && <Text variant="footnote">{error}</Text>}
      <Button variant="toggle" pressed={state?.screenTime} onPress={run(() => prototype().requestScreenTime())}>
        {t(state?.screenTime ? 'iosTest.permitted' : 'iosTest.permission')}
      </Button>
      <Button variant="toggle" disabled={!state?.screenTime} onPress={run(() => prototype().pickApps())}>
        {t('iosTest.pick')}
      </Button>
      <Button variant="toggle" onPress={run(() => prototype().connectDevice())}>
        {t('iosTest.connect')}
      </Button>
      <Button
        variant="toggle"
        pressed={state?.pretendNear}
        onPress={run(() => prototype().setPretendNear(!state?.pretendNear))}
      >
        {t('iosTest.pretend')}
      </Button>
      <Button variant="toggle" onPress={run(() => prototype().stopAll())}>
        {t('iosTest.stop')}
      </Button>
      <Text variant="h3">{t('iosTest.log')}</Text>
      <Button variant="toggle" onPress={run(async () => void (await Share.share({ message: log })))}>
        {t('iosTest.share')}
      </Button>
      <Button variant="toggle" onPress={run(() => prototype().clearLog())}>
        {t('iosTest.clear')}
      </Button>
      <Text variant="caption" selectable>
        {log.trimEnd().split('\n').slice(-SHOWN_LINES).reverse().join('\n') || t('iosTest.empty')}
      </Text>
    </Screen>
  );
}
