import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { Card } from './Card';
import { Segmented } from './Segmented';
import { Text } from './Text';
import type { BlockMode, Limit } from '@/modules/blocker/src';
import { layout, spacing } from '@/theme/tokens';

const MINUTES = [5, 10, 15, 20, 30, 45, 60] as const;
const MAX_OPENS = 20;

interface RulesEditorProps {
  mode: BlockMode;
  limit: Limit;
  onChange: (change: { mode?: BlockMode; limit?: Limit }) => void;
}

/** When something is blocked, and how often and how long it opens. */
export function RulesEditor({ mode, limit, onChange }: RulesEditorProps) {
  const { t } = useTranslation();
  const { opensPerDay, minutes } = limit;
  const setOpens = (next: number) => onChange({ limit: { ...limit, opensPerDay: next } });

  return (
    <>
      <Card title={t('rules.when')}>
        <Segmented
          options={(['near', 'always'] as const).map((value) => ({ value, label: t(`apps.${value}`) }))}
          value={mode}
          onChange={(value) => onChange({ mode: value })}
        />
        <Text variant="caption">{t(`rules.${mode}Body`)}</Text>
      </Card>

      {mode === 'always' && (
        <Card title={t('rules.opens')}>
          <View style={styles.stepper}>
            <Button
              variant="toggle"
              accessibilityLabel={t('rules.fewer')}
              disabled={opensPerDay <= 1}
              style={opensPerDay <= 1 && styles.disabled}
              onPress={() => setOpens(opensPerDay - 1)}
            >
              −
            </Button>
            <Text variant="h2" align="center" style={styles.count} accessibilityLiveRegion="polite">
              {opensPerDay}
            </Text>
            <Button
              variant="toggle"
              accessibilityLabel={t('rules.more')}
              disabled={opensPerDay >= MAX_OPENS}
              style={opensPerDay >= MAX_OPENS && styles.disabled}
              onPress={() => setOpens(opensPerDay + 1)}
            >
              +
            </Button>
          </View>
          <Text variant="label">{t('rules.length')}</Text>
          <View style={styles.options}>
            {MINUTES.map((value) => (
              <Button
                key={value}
                variant="toggle"
                pressed={minutes === value}
                onPress={() => onChange({ limit: { ...limit, minutes: value } })}
              >
                {`${value} min`}
              </Button>
            ))}
          </View>
          <Text variant="caption">{t('rules.total', { minutes: opensPerDay * minutes })}</Text>
        </Card>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { flex: 1 },
  disabled: { opacity: layout.disabledOpacity },
});
