import { useState, type ReactElement, type ReactNode } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from './Button';
import { SearchField } from './SearchField';
import { Text } from './Text';
import { appCategories, type AppCategory, type InstalledApp } from '@/modules/blocker/src';
import { spacing } from '@/theme/tokens';

type Filter = 'chosen' | 'all' | AppCategory;

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

interface AppBrowserProps {
  /** Null until loaded. */
  apps: InstalledApp[] | null;
  /** Shown above the search and scrolls away with the list. */
  header: ReactNode;
  initialFilter: 'chosen' | 'all';
  isChosen: (packageName: string) => boolean;
  /** Names the filter for the chosen apps. */
  chosenLabel: string;
  noneChosen: string;
  renderApp: (app: InstalledApp) => ReactElement;
  /** Room at the end for a bar that floats over the list. */
  bottomSpace?: number;
  /** iOS only: apps or websites were added. */
  onAdded?: () => void;
}

/** Search and categories over the installed apps. */
export function AppBrowser({
  apps,
  header,
  initialFilter,
  isChosen,
  chosenLabel,
  noneChosen,
  renderApp,
  bottomSpace = 0,
}: AppBrowserProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>(initialFilter);

  const filters: Filter[] = [
    'chosen',
    'all',
    ...appCategories.filter((id) => apps?.some((app) => app.category === id)),
  ];
  const query = plain(search.trim());
  // A search looks everywhere, so a chosen category cannot hide a match.
  const visible = (apps ?? []).filter((app) => {
    if (query) return plain(app.label).includes(query);
    if (filter === 'all') return true;
    return filter === 'chosen' ? isChosen(app.packageName) : app.category === filter;
  });

  return (
    <FlatList
      data={visible}
      keyExtractor={(app) => app.packageName}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.list, { paddingBottom: spacing[8] + bottomSpace }]}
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
                  {id === 'chosen' ? chosenLabel : t(`apps.categories.${id}`)}
                </Button>
              ))}
            </ScrollView>
          )}
        </View>
      }
      ListEmptyComponent={
        apps ? (
          <Text variant="body" style={styles.empty}>
            {!query && filter === 'chosen' ? noneChosen : t('apps.none')}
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
  // Reaches the screen edges, so a cut-off button shows there is more to scroll.
  filters: { flexGrow: 0, marginHorizontal: -spacing[5] },
  filterRow: { gap: spacing[2], paddingHorizontal: spacing[5] },
  empty: { paddingVertical: spacing[4] },
});
