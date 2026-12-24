import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { updateRules, useRules } from './useRules';
import { blocker, type BlockMode, type InstalledApp } from '@/modules/blocker/src';

function setMode(packageName: string, mode: BlockMode | undefined) {
  updateRules((rules) => {
    const known = rules.apps.some((app) => app.packageName === packageName);
    const apps = !mode
      ? rules.apps.filter((app) => app.packageName !== packageName)
      : known
        ? rules.apps.map((app) => (app.packageName === packageName ? { packageName, mode } : app))
        : [...rules.apps, { packageName, mode }];
    return { ...rules, apps };
  });
}

/** Installed apps and their block modes. The list reloads whenever the screen comes back into view. */
export function useAppRules() {
  const rules = useRules();
  const [apps, setApps] = useState<InstalledApp[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      blocker.listLaunchableApps().then(setApps);
    }, []),
  );

  const modeOf = (packageName: string) => rules?.apps.find((app) => app.packageName === packageName)?.mode;

  return { apps, rules, modeOf, setMode };
}
