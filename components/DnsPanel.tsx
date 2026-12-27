import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { Text } from './Text';
import { TextField } from './TextField';
import { blocker, type DnsConnectResult, type DnsStatus } from '@/modules/blocker/src';
import { spacing } from '@/theme/tokens';

/** Set in app.json once cloud/ is deployed. Without it there is nothing to connect to. */
export const dnsServer = (Constants.expoConfig?.extra?.dnsServer as string | null | undefined) ?? null;

interface DnsPanelProps {
  dns: DnsStatus | null;
  refresh: () => Promise<void>;
}

/** Connects website blocking, then walks through Android's Private DNS setting. */
export function DnsPanel({ dns, refresh }: DnsPanelProps) {
  const [disconnected, setDisconnected] = useState(false);
  return dns ? (
    <Connected dns={dns} refresh={refresh} onDisconnected={() => setDisconnected(true)} />
  ) : (
    <Connect refresh={refresh} disconnected={disconnected} />
  );
}

function Connect({ refresh, disconnected }: { refresh: () => Promise<void>; disconnected: boolean }) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Exclude<DnsConnectResult, 'ok'> | null>(null);

  const connect = async () => {
    if (!dnsServer || busy) return;
    setBusy(true);
    setFailure(null);
    const result = await blocker.connectDns(dnsServer, code.trim());
    setBusy(false);
    if (result !== 'ok') setFailure(result);
    await refresh();
  };

  return (
    <View style={styles.group}>
      {disconnected && <Text variant="body">{t('dns.disconnected')}</Text>}
      <Text variant="body">{t('dns.body')}</Text>
      <Text variant="caption">{t('dns.privacy')}</Text>
      <TextField
        value={code}
        onChangeText={setCode}
        placeholder={t('dns.code')}
        accessibilityLabel={t('dns.code')}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
      />
      {failure && (
        <Text variant="body" accessibilityLiveRegion="polite">
          {t(`dns.failed.${failure}`)}
        </Text>
      )}
      <Button variant="toggle" disabled={busy || !code.trim()} onPress={connect}>
        {t('dns.connect')}
      </Button>
    </View>
  );
}

interface ConnectedProps extends DnsPanelProps {
  dns: DnsStatus;
  onDisconnected: () => void;
}

function Connected({ dns, refresh, onDisconnected }: ConnectedProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const disconnect = async () => {
    setBusy(true);
    const done = await blocker.disconnectDns();
    setBusy(false);
    setFailed(!done);
    if (done) onDisconnected();
    await refresh();
  };

  return (
    <View style={styles.group}>
      {dns.privateDns === null && <Text variant="body">{t('dns.serviceOff')}</Text>}
      {(dns.privateDns === 'off' || dns.privateDns === 'other') && (
        <>
          <Text variant="body">{t(dns.privateDns === 'off' ? 'dns.enter' : 'dns.other')}</Text>
          <Text variant="label" selectable>
            {dns.hostname}
          </Text>
          <Button
            variant="toggle"
            onPress={async () => {
              await blocker.copyText(dns.hostname);
              setCopied(true);
            }}
          >
            {t(copied ? 'dns.copied' : 'dns.copy')}
          </Button>
          <Button variant="toggle" onPress={() => Linking.sendIntent('android.settings.WIRELESS_SETTINGS')}>
            {t('dns.open')}
          </Button>
        </>
      )}
      {dns.privateDns === 'ours' && dns.inSync && <Text variant="body">{t('dns.inSync')}</Text>}
      {dns.privateDns !== null && !dns.inSync && <Text variant="body">{t('dns.outOfSync')}</Text>}
      {dns.vpn && !dns.inSync && <Text variant="body">{t('dns.vpn')}</Text>}
      {failed && (
        <Text variant="body" accessibilityLiveRegion="polite">
          {t('dns.disconnectFailed')}
        </Text>
      )}
      <Button variant="text" disabled={busy} onPress={disconnect} style={styles.start}>
        {t('dns.disconnect')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  start: { alignSelf: 'flex-start' },
});
