import { useTranslation } from 'react-i18next';

import { Text } from './Text';

export interface PassTextProps {
  packageName: string;
  label: string;
  time: string;
}

/** One app that is open for now. */
export function PassText({ label, time }: PassTextProps) {
  const { t } = useTranslation();
  return <Text variant="body">{t('status.passUntil', { app: label, time })}</Text>;
}
