import { useState } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Card, LinkCard } from '@/components/Card';
import { DnsPanel, dnsServer } from '@/components/DnsPanel';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { ServicePanel } from '@/components/ServicePanel';
import { Text } from '@/components/Text';
import { useBlockerState } from '@/hooks/useBlockerState';
import { updateRules, useRules } from '@/hooks/useRules';
import { languages, useLanguage } from '@/i18n';
import { useMotion } from '@/theme/motion';

const LANGUAGE_NAMES = { en: 'settings.english', es: 'settings.spanish' } as const;

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { state, refresh } = useBlockerState();
  const rules = useRules();
  const [dnsOpen, setDnsOpen] = useState(false);
  const { language, setLanguage } = useLanguage();
  const { userPaused, reduceMotion, togglePaused } = useMotion();

  return (
    <Screen inTabs>
      <Text variant="h1">{t('settings.eyebrow')}</Text>

      {state && !state.serviceRunning && (
        <Card title={t('service.title')}>
          <ServicePanel state={state} />
        </Card>
      )}

      {rules && (
        <Card title={t('groups.title')}>
          <Segmented
            options={[
              { value: 'on', label: t('groups.switchOn') },
              { value: 'off', label: t('groups.switchOff') },
            ]}
            value={rules.groupsEnabled ? 'on' : 'off'}
            onChange={(value) => updateRules((current) => ({ ...current, groupsEnabled: value === 'on' }))}
          />
          <Text variant="caption">{t(rules.groupsEnabled ? 'groups.onBody' : 'groups.offBody')}</Text>
        </Card>
      )}

      <Card title={t('settings.language')}>
        <Segmented
          options={languages.map((id) => ({ value: id, label: t(LANGUAGE_NAMES[id]) }))}
          value={language}
          onChange={setLanguage}
        />
      </Card>

      <Card title={t('settings.motion')}>
        <Text variant="caption">{t(reduceMotion ? 'settings.systemReduced' : 'settings.motionHint')}</Text>
        {!reduceMotion && (
          <Button variant="toggle" pressed={userPaused} onPress={togglePaused}>
            {t(userPaused ? 'header.resumeMotion' : 'settings.pauseMotion')}
          </Button>
        )}
      </Card>

      {Platform.OS === 'ios' ? (
        // Screen Time closes websites in every browser, so there is nothing to set up.
        <Card title={t('websites.title')}>
          <Text variant="caption">{t('websites.body')}</Text>
        </Card>
      ) : (
        <Card title={t('websites.title')}>
          <Text variant="caption">{t('websites.body')}</Text>
          {state && (dnsServer || state.dns) && (
            <>
              <Button variant="toggle" pressed={dnsOpen} onPress={() => setDnsOpen(!dnsOpen)}>
                {t(state.dns ? 'dns.on' : 'dns.title')}
              </Button>
              {dnsOpen && <DnsPanel dns={state.dns} refresh={refresh} />}
            </>
          )}
        </Card>
      )}

      <LinkCard title={t('settings.test')} onPress={() => router.push('/testing')} />
    </Screen>
  );
}
