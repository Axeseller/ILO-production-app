import { useState, type ReactNode } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppRuleRow } from './AppRuleRow';
import { Button } from './Button';
import { Hairline } from './Hairline';
import { SearchField } from './SearchField';
import { Text } from './Text';
import { useAppRules } from '@/hooks/useAppRules';
import { useBlockerState } from '@/hooks/useBlockerState';
import { appCategories, type AppCategory } from '@/modules/blocker/src';
import { spacing } from '@/theme/tokens';

type Filter = 'blocked' | 'all' | AppCategory;

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

interface AppBrowserProps {
  /** Shown above the search and scrolls away with the list. */
  header: ReactNode;
  initialFilter: 'blocked' | 'all';
}

/** Search, categories and a block mode for each app. */
export function AppBrowser({ header, initialFilter }: AppBrowserProps) {
  const { t } = useTranslation();
  const { apps, modeOf, setMode } = useAppRules();
  const websites = !!useBlockerState().state?.dns;
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>(initialFilter);

  const filters: Filter[] = [
    'blocked',
    'all',
    ...appCategories.filter((id) => apps?.some((app) => app.category === id)),
  ];
  const query = plain(search.trim());
  // A search looks everywhere, so a chosen category cannot hide a match.
  const visible = (apps ?? []).filter((app) => {
    if (query) return plain(app.label).includes(query);
    if (filter === 'all') return true;
    return filter === 'blocked' ? modeOf(app.packageName) !== undefined : app.category === filter;
  });

  return (
    <FlatList
      data={visible}
      keyExtractor={(app) => app.packageName}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.list}
      ItemSeparatorComponent={RowDivider}
      ListHeaderComponent={
        <View style={styles.header}>
          {header}
          <SearchField value={search} onChangeText={setSearch} placeholder={t('apps.search')} />
          {!query && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filters}
              contentContainerStyle={styles.filterRow}
            >
              {filters.map((id) => (
                <Button key={id} variant="toggle" pressed={filter === id} onPress={() => setFilter(id)}>
                  {t(`apps.categories.${id}`)}
                </Button>
              ))}
            </ScrollView>
          )}
        </View>
      }
      ListEmptyComponent={
        apps ? (
          <Text variant="body" style={styles.empty}>
            {t(!query && filter === 'blocked' ? 'apps.empty' : 'apps.none')}
          </Text>
        ) : undefined
      }
      renderItem={({ item }) => (
        <AppRuleRow
          app={item}
          mode={modeOf(item.packageName)}
          appOnly={websites && !item.hasWebsite}
          onChange={(mode) => setMode(item.packageName, mode)}
        />
      )}
    />
  );
}

function RowDivider() {
  return <Hairline variant="row" />;
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: spacing[5], paddingBottom: spacing[8] },
  header: { gap: spacing[4], paddingBottom: spacing[3] },
  // Reaches the screen edges, so a cut-off button shows there is more to scroll.
  filters: { flexGrow: 0, marginHorizontal: -spacing[5] },
  filterRow: { gap: spacing[2], paddingHorizontal: spacing[5] },
  empty: { paddingVertical: spacing[4] },
});
