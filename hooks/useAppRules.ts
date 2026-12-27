import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { useRules } from './useRules';
import { blocker, type InstalledApp } from '@/modules/blocker/src';

/** Installed apps and the rules. The list reloads whenever the screen comes back into view. */
export function useAppRules() {
  const rules = useRules();
  const [apps, setApps] = useState<InstalledApp[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      blocker.listLaunchableApps().then(setApps);
    }, []),
  );

  const labelOf = (packageName: string) => apps?.find((app) => app.packageName === packageName)?.label ?? packageName;

  return { apps, rules, labelOf };
}
