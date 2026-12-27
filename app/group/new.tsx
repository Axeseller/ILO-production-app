import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { updateRules, useRules } from '@/hooks/useRules';
import { DEFAULT_LIMIT, newId } from '@/lib/rules';
import { layout, NAME_LENGTH, spacing } from '@/theme/tokens';

const IDEAS = ['social', 'video', 'games', 'news'] as const;

export default function NewGroupScreen() {
  const { t } = useTranslation();
  const rules = useRules();
  const [name, setName] = useState('');
  const ready = rules !== null && name.trim() !== '';

  const create = () => {
    const id = newId();
    updateRules((current) => ({
      ...current,
      groups: [
        ...current.groups,
        { id, name: name.trim(), packages: [], mode: 'always', limit: DEFAULT_LIMIT, sharedOpens: true },
      ],
    }));
    router.replace({ pathname: '/group/[id]', params: { id } });
  };

  return (
    <Screen>
      <View style={styles.group}>
        <Text variant="h2">{t('groups.new')}</Text>
        <Text variant="body">{t('groups.body')}</Text>
      </View>
      <View style={styles.group}>
        <Text variant="label">{t('groups.name')}</Text>
        <TextField
          value={name}
          onChangeText={setName}
          placeholder={t('groups.ideas.social')}
          accessibilityLabel={t('groups.name')}
          maxLength={NAME_LENGTH}
          returnKeyType="done"
        />
        <View style={styles.options}>
          {IDEAS.map((idea) => (
            <Button
              key={idea}
              variant="toggle"
              pressed={name === t(`groups.ideas.${idea}`)}
              onPress={() => setName(t(`groups.ideas.${idea}`))}
            >
              {t(`groups.ideas.${idea}`)}
            </Button>
          ))}
        </View>
      </View>
      <View style={styles.group}>
        <Button disabled={!ready} style={!ready && styles.disabled} onPress={create}>
          {t('groups.create')}
        </Button>
        <Button variant="text" onPress={() => router.back()} style={styles.start}>
          {t('schedules.form.cancel')}
        </Button>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  disabled: { opacity: layout.disabledOpacity },
  start: { alignSelf: 'flex-start' },
});
