import { useTranslation } from 'react-i18next';

import type { BlockerState } from '@/modules/blocker/src';

/** How the Focus Device is doing, in words. While connected the distance comes with it. */
export function useDeviceStatus(state: BlockerState | null) {
  const { t, i18n } = useTranslation();
  if (!state) return { connected: false, text: '' };
  const link = state.link ?? (state.deviceAddress ? 'service_off' : 'not_chosen');
  const connected = link === 'connected';
  const parts = [t(`device.${link}`)];
  if (connected && state.distanceCm !== null) {
    const metres = (state.distanceCm / 100).toLocaleString(i18n.language, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    parts.push(t('device.distance', { metres }));
  }
  return { connected, text: parts.join(' ') };
}
