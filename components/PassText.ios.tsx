import { useTranslation } from 'react-i18next';

import { AppName } from './AppName';
import type { PassTextProps } from './PassText';
import { Text } from './Text';

/** The name is drawn by iOS, so it cannot stand inside the sentence. */
export function PassText({ packageName, label, time }: PassTextProps) {
  const { t } = useTranslation();
  return (
    <>
      <AppName packageName={packageName} label={label} />
      <Text variant="caption">{t('iphone.passUntil', { time })}</Text>
    </>
  );
}
