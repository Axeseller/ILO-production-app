import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { blocker, type BlockMode, type InstalledApp, type Rules } from '@/modules/blocker/src';

/** Installed apps and their block modes. Reloads whenever the screen comes back into view. */
export function useAppRules() {
  const [apps, setApps] = useState<InstalledApp[] | null>(null);
  const [rules, setRules] = useState<Rules | null>(null);
  // Latest rules, so two quick taps never overwrite each other.
  const latest = useRef<Rules | null>(null);

  const update = useCallback((next: Rules) => {
    latest.current = next;
    setRules(next);
  }, []);

  useFocusEffect(
    useCallback(() => {
      blocker.getRules().then(update);
      blocker.listLaunchableApps().then(setApps);
    }, [update]),
  );

  const setMode = useCallback(
    (packageName: string, mode: BlockMode | undefined) => {
      if (!latest.current) return;
      const existing = latest.current.apps;
      const known = existing.some((app) => app.packageName === packageName);
      const next = !mode
        ? existing.filter((app) => app.packageName !== packageName)
        : known
          ? existing.map((app) => (app.packageName === packageName ? { packageName, mode } : app))
          : [...existing, { packageName, mode }];
      update({ ...latest.current, apps: next });
      blocker.setRules(latest.current);
    },
    [update],
  );

  const modeOf = (packageName: string) => rules?.apps.find((app) => app.packageName === packageName)?.mode;

  return { apps, rules, modeOf, setMode };
}
