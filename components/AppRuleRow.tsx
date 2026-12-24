import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { Text } from './Text';
import { blocker, type BlockMode, type InstalledApp } from '@/modules/blocker/src';
import { colors, layout, radius, spacing } from '@/theme/tokens';

interface AppRuleRowProps {
  app: InstalledApp;
  /** Undefined when the app is not blocked. */
  mode: BlockMode | undefined;
  /** Website blocking is on, but cannot cover this app's website. */
  appOnly: boolean;
  onChange: (mode: BlockMode | undefined) => void;
}

const icons = new Map<string, string | null>();

function useAppIcon(packageName: string) {
  const [icon, setIcon] = useState(icons.get(packageName) ?? null);
  useEffect(() => {
    let current = true;
    if (icons.has(packageName)) {
      setIcon(icons.get(packageName) ?? null);
      return;
    }
    setIcon(null);
    blocker.getAppIcon(packageName).then((next) => {
      icons.set(packageName, next);
      if (current) setIcon(next);
    });
    return () => {
      current = false;
    };
  }, [packageName]);
  return icon;
}

/** One app: a Block button, or its mode once it is blocked. */
export function AppRuleRow({ app, mode, appOnly, onChange }: AppRuleRowProps) {
  const { t } = useTranslation();
  const icon = useAppIcon(app.packageName);
  const named = (action: string) => `${app.label}: ${action}`;

  return (
    <View style={styles.row}>
      <View style={styles.heading}>
        {icon ? <Image source={{ uri: icon }} style={styles.icon} /> : <View style={[styles.icon, styles.placeholder]} />}
        <Text variant="label" numberOfLines={2} style={styles.name}>
          {app.label}
        </Text>
        {!mode && (
          <Button variant="toggle" accessibilityLabel={named(t('apps.block'))} onPress={() => onChange('near')}>
            {t('apps.block')}
          </Button>
        )}
      </View>
      {mode && appOnly && <Text variant="caption">{t('apps.appOnly')}</Text>}
      {mode && (
        <View style={styles.options}>
          {(['near', 'always'] as const).map((option) => (
            <Button
              key={option}
              variant="toggle"
              pressed={mode === option}
              accessibilityLabel={named(t(`apps.${option}`))}
              onPress={() => onChange(option)}
            >
              {t(`apps.${option}`)}
            </Button>
          ))}
          <Button variant="text" accessibilityLabel={named(t('apps.remove'))} onPress={() => onChange(undefined)}>
            {t('apps.remove')}
          </Button>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing[3], paddingVertical: spacing[3] },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], minHeight: layout.tapTarget },
  icon: { width: spacing[8], height: spacing[8] },
  placeholder: { backgroundColor: colors.surface, borderRadius: radius.full },
  name: { flex: 1 },
  options: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing[2], columnGap: spacing[3] },
});
