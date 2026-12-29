import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { AppBrowser } from './AppBrowser';
import { AppRuleRow } from './AppRuleRow';
import { useAppRules } from '@/hooks/useAppRules';
import { updateRules } from '@/hooks/useRules';
import { activeGroup, changeApp } from '@/lib/rules';

interface AppRuleListProps {
  header: ReactNode;
  initialFilter: 'chosen' | 'all';
  bottomSpace?: number;
}

/** Every app with its rules. Empty until the rules are loaded. */
export function AppRuleList({ header, initialFilter, bottomSpace }: AppRuleListProps) {
  const { t } = useTranslation();
  const { apps, rules, reload } = useAppRules();
  if (!rules) return null;
  const ruleOf = (packageName: string) => rules.apps.find((app) => app.packageName === packageName);

  return (
    <AppBrowser
      onAdded={reload}
      apps={apps}
      header={header}
      initialFilter={initialFilter}
      bottomSpace={bottomSpace}
      isChosen={(packageName) => ruleOf(packageName) !== undefined}
      chosenLabel={t('apps.categories.blocked')}
      noneChosen={t('apps.empty')}
      renderApp={(app) => (
        <AppRuleRow
          app={app}
          rule={ruleOf(app.packageName)}
          group={activeGroup(rules, app.packageName)}
          onMode={(mode) => updateRules((current) => changeApp(current, app.packageName, { mode }))}
        />
      )}
    />
  );
}
