import { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppRuleRow } from '@/components/AppRuleRow';
import { Button } from '@/components/Button';
import { Hairline } from '@/components/Hairline';
import { SearchField } from '@/components/SearchField';
import { Text } from '@/components/Text';
import { useAppRules } from '@/hooks/useAppRules';
import { appCategories, type AppCategory } from '@/modules/blocker/src';
import { colors, spacing } from '@/theme/tokens';

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export default function AppsScreen() {
  const { t } = useTranslation();
  const { apps, modeOf, setMode } = useAppRules();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<AppCategory | null>(null);

  const categories = useMemo(
    () => appCategories.filter((id) => apps?.some((app) => app.category === id)),
    [apps],
  );
  const query = plain(search.trim());
  // A search looks everywhere, so a chosen category cannot hide a match.
  const visible = (apps ?? []).filter((app) =>
    query ? plain(app.label).includes(query) : !category || app.category === category,
  );

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.title}>
          <Text variant="h2">{t('apps.title')}</Text>
          <Button variant="text" onPress={() => router.back()}>
            {t('apps.done')}
          </Button>
        </View>
        <SearchField value={search} onChangeText={setSearch} placeholder={t('apps.search')} />
      </View>
      {!query && categories.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filters}
          contentContainerStyle={styles.filterRow}
        >
          <Button variant="toggle" pressed={category === null} onPress={() => setCategory(null)}>
            {t('apps.categories.all')}
          </Button>
          {categories.map((id) => (
            <Button key={id} variant="toggle" pressed={category === id} onPress={() => setCategory(id)}>
              {t(`apps.categories.${id}`)}
            </Button>
          ))}
        </ScrollView>
      )}
      <FlatList
        data={visible}
        keyExtractor={(app) => app.packageName}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={RowDivider}
        ListEmptyComponent={apps ? <Text variant="body">{t('apps.none')}</Text> : undefined}
        renderItem={({ item }) => (
          <AppRuleRow app={item} mode={modeOf(item.packageName)} onChange={(mode) => setMode(item.packageName, mode)} />
        )}
      />
    </View>
  );
}

function RowDivider() {
  return <Hairline variant="row" />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingTop: spacing[16] },
  header: { gap: spacing[4], paddingHorizontal: spacing[5] },
  title: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  filters: { flexGrow: 0, marginTop: spacing[4] },
  filterRow: { gap: spacing[2], paddingHorizontal: spacing[5] },
  list: { paddingHorizontal: spacing[5], paddingTop: spacing[3], paddingBottom: spacing[16] },
});
