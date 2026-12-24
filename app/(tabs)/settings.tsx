import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { DnsPanel, dnsServer } from '@/components/DnsPanel';
import { FocusDevicePanel } from '@/components/FocusDevicePanel';
import { Hairline } from '@/components/Hairline';
import { Screen } from '@/components/Screen';
import { ServicePanel } from '@/components/ServicePanel';
import { Text } from '@/components/Text';
import { useBlockerState } from '@/hooks/useBlockerState';
import { languages, useLanguage } from '@/i18n';
import { useMotion } from '@/theme/motion';
import { spacing } from '@/theme/tokens';

const LANGUAGE_NAMES = { en: 'settings.english', es: 'settings.spanish' } as const;

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { state, refresh } = useBlockerState();
  const [dnsOpen, setDnsOpen] = useState(false);
  const { language, setLanguage } = useLanguage();
  const { userPaused, reduceMotion, togglePaused } = useMotion();

  return (
    <Screen inTabs>
      <Text variant="h2">{t('settings.eyebrow')}</Text>

      {state && !state.serviceRunning && (
        <View style={styles.group}>
          <Text variant="h3">{t('service.title')}</Text>
          <ServicePanel state={state} />
        </View>
      )}

      {state && (
        <View style={styles.group}>
          <Text variant="h3">{t('device.title')}</Text>
          <FocusDevicePanel state={state} refresh={refresh} />
        </View>
      )}

      <View style={styles.group}>
        <Text variant="h3">{t('websites.title')}</Text>
        <Text variant="body">{t('websites.body')}</Text>
        {state && (dnsServer || state.dns) && (
          <>
            <Button variant="toggle" pressed={dnsOpen} onPress={() => setDnsOpen(!dnsOpen)}>
              {t(state.dns ? 'dns.on' : 'dns.title')}
            </Button>
            {dnsOpen && <DnsPanel dns={state.dns} refresh={refresh} />}
          </>
        )}
      </View>

      <Hairline variant="row" />

      <View style={styles.group}>
        <Text variant="h3">{t('settings.language')}</Text>
        <View style={styles.options}>
          {languages.map((id) => (
            <Button key={id} variant="toggle" pressed={language === id} onPress={() => setLanguage(id)}>
              {t(LANGUAGE_NAMES[id])}
            </Button>
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <Text variant="h3">{t('settings.motion')}</Text>
        <Text variant="body">{t(reduceMotion ? 'settings.systemReduced' : 'settings.motionHint')}</Text>
        {!reduceMotion && (
          <Button variant="toggle" pressed={userPaused} onPress={togglePaused}>
            {t('settings.pauseMotion')}
          </Button>
        )}
      </View>

      <Hairline variant="row" />

      <Button variant="text" onPress={() => router.push('/testing')} style={styles.start}>
        {t('settings.test')}
      </Button>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  start: { alignSelf: 'flex-start' },
});
