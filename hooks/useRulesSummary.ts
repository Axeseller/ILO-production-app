import { useTranslation } from 'react-i18next';

import type { AppRule } from '@/modules/blocker/src';

/** Rules in one line, such as "Always · 4 opens a day, 15 min each". */
export function useRulesSummary() {
  const { t } = useTranslation();
  return ({ mode, limit }: Pick<AppRule, 'mode' | 'limit'>) => {
    if (mode === 'near') return t('rules.nearSummary');
    const { opensPerDay, minutes } = limit;
    const opens = t('rules.someOpens', { count: opensPerDay, minutes });
    return `${t('apps.always')} · ${opens}`;
  };
}
