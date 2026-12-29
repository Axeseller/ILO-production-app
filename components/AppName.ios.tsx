import { StyleSheet } from 'react-native';

import { Text } from './Text';
import { TokenView } from './TokenView.ios';
import { isSite } from '@/lib/rules';
import { layout } from '@/theme/tokens';

interface AppNameProps {
  packageName: string;
  label: string;
  variant?: 'label' | 'h1';
}

/** A typed website has a name we know; everything else is drawn by iOS. */
export function AppName({ packageName, label, variant = 'label' }: AppNameProps) {
  if (isSite(packageName)) {
    return (
      <Text variant={variant} numberOfLines={2}>
        {label}
      </Text>
    );
  }
  return <TokenView item={packageName} icon={false} style={styles.name} />;
}

const styles = StyleSheet.create({ name: { height: layout.tapTarget / 2, alignSelf: 'stretch' } });
