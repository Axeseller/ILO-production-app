import { useTranslation } from 'react-i18next';

import type { ScheduleTarget } from '@/lib/rules';
import type { Rules } from '@/modules/blocker/src';

/** Names what a schedule closes, such as "Closes Social media". */
export function useScheduleTarget(rules: Rules | null, labelOf: (packageName: string) => string) {
  const { t } = useTranslation();
  return ({ groupId, packageName }: ScheduleTarget) => {
    if (groupId !== null) {
      return t('schedules.closes', { name: rules?.groups.find((group) => group.id === groupId)?.name ?? '' });
    }
    return packageName !== null ? t('schedules.closes', { name: labelOf(packageName) }) : t('schedules.closesAll');
  };
}
