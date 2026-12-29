import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useRules } from './useRules';
import { blocker, type InstalledApp } from '@/modules/blocker/src';

/** Installed apps and the rules. The list reloads whenever the screen comes back into view. */
export function useAppRules() {
  const rules = useRules();
  const [apps, setApps] = useState<InstalledApp[] | null>(null);

  const { t } = useTranslation();

  const reload = useCallback(() => {
    blocker.listLaunchableApps().then(setApps);
  }, []);
  useFocusEffect(reload);
  // Apps chosen or removed change the list as well.
  const count = rules?.apps.length;
  useEffect(reload, [count, reload]);

  // iOS does not tell apps' names, so sentences about one say "this app".
  const labelOf = (packageName: string) => {
    const app = apps?.find((other) => other.packageName === packageName);
    return app ? app.label || t('iphone.thisApp') : packageName;
  };

  return { apps, rules, labelOf, reload };
}
