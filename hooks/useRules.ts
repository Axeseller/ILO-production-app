import { useEffect, useSyncExternalStore } from 'react';

import { blocker, type Rules } from '@/modules/blocker/src';

/**
 * One copy of the rules for every screen. This app is the only writer, so it is read from the phone
 * once; two tabs can then never save over each other's change.
 */
let rules: Rules | null = null;
let loading = false;
const listeners = new Set<() => void>();

function publish(next: Rules) {
  rules = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function load() {
  if (rules || loading) return;
  loading = true;
  try {
    publish(await blocker.getRules());
  } finally {
    loading = false;
  }
}

/** Does nothing until the rules are loaded, so a save can never drop what is stored. */
export function updateRules(change: (current: Rules) => Rules) {
  if (!rules) return;
  publish(change(rules));
  blocker.setRules(rules);
}

/** Null until loaded. */
export function useRules() {
  useEffect(() => {
    load();
  }, []);
  return useSyncExternalStore(subscribe, () => rules);
}
