import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { blocker, type BlockerState } from '@/modules/blocker/src';

/** Live state of the blocker. Null until first read. */
export function useBlockerState() {
  const [state, setState] = useState<BlockerState | null>(null);
  const refresh = useCallback(async () => setState(await blocker.getState()), []);

  useEffect(() => {
    refresh();
    const changes = blocker.onStateChange(refresh);
    // Accessibility and pairing happen in system settings, so check again on return.
    const focus = AppState.addEventListener('change', (next) => {
      if (next === 'active') refresh();
    });
    return () => {
      changes.remove();
      focus.remove();
    };
  }, [refresh]);

  return { state, refresh };
}
