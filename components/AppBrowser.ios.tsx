import { useState, type ReactElement, type ReactNode } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { Card } from './Card';
import { ServicePanel } from './ServicePanel';
import { Text } from './Text';
import { TextField } from './TextField';
import { useBlockerState } from '@/hooks/useBlockerState';
import { reloadRules } from '@/hooks/useRules';
import { blocker, type InstalledApp } from '@/modules/blocker/src';
import { spacing } from '@/theme/tokens';

interface AppBrowserProps {
  apps: InstalledApp[] | null;
  header: ReactNode;
  initialFilter: 'chosen' | 'all';
  isChosen: (packageName: string) => boolean;
  chosenLabel: string;
  noneChosen: string;
  renderApp: (app: InstalledApp) => ReactElement;
  bottomSpace?: number;
  /** Called after apps or websites were added, so the list can be read again. */
  onAdded?: () => void;
}

/**
 * iOS gives no list of installed apps. The list is what was chosen in Apple's picker, plus typed
 * websites, so there is nothing to search or sort into categories.
 */
export function AppBrowser({ apps, header, renderApp, bottomSpace = 0, onAdded }: AppBrowserProps) {
  const { t } = useTranslation();
  const { state } = useBlockerState();
  const [site, setSite] = useState('');
  const [invalid, setInvalid] = useState(false);

  const added = async () => {
    await reloadRules();
    onAdded?.();
  };
  const pick = async () => {
    await blocker.pickApps();
    await added();
  };
  const addSite = async () => {
    if (!site.trim()) return;
    const ok = await blocker.addWebsite(site);
    setInvalid(!ok);
    if (ok) {
      setSite('');
      await added();
    }
  };

  return (
    <FlatList
      data={apps ?? []}
      keyExtractor={(app) => app.packageName}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[styles.list, { paddingBottom: spacing[8] + bottomSpace }]}
      ListHeaderComponent={
        <View style={styles.header}>
          {header}
          {state && !state.serviceRunning && (
            <Card title={t('service.title')}>
              <ServicePanel state={state} />
            </Card>
          )}
          <Button variant="toggle" disabled={!state?.serviceRunning} onPress={pick}>
            {t('iphone.choose')}
          </Button>
          <TextField
            value={site}
            onChangeText={setSite}
            onSubmitEditing={addSite}
            placeholder={t('iphone.sitePlaceholder')}
            accessibilityLabel={t('iphone.sitePlaceholder')}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="done"
          />
          {invalid && <Text variant="caption">{t('iphone.siteInvalid')}</Text>}
          <Button variant="toggle" disabled={!site.trim()} onPress={addSite}>
            {t('iphone.addSite')}
          </Button>
        </View>
      }
      ListEmptyComponent={
        apps ? (
          <Text variant="body" style={styles.empty}>
            {t('apps.empty')}
          </Text>
        ) : undefined
      }
      renderItem={({ item }) => renderApp(item)}
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing[2], paddingHorizontal: spacing[5] },
  header: { gap: spacing[4], paddingBottom: spacing[3] },
  empty: { paddingVertical: spacing[4] },
});
