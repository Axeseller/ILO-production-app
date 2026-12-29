import { StyleSheet } from 'react-native';

import { TokenView } from './TokenView.ios';
import { spacing } from '@/theme/tokens';

/** Decorative: the app's name always stands beside it. */
export function AppIcon({ packageName }: { packageName: string }) {
  return <TokenView item={packageName} icon style={styles.icon} />;
}

const styles = StyleSheet.create({ icon: { width: spacing[8], height: spacing[8] } });
