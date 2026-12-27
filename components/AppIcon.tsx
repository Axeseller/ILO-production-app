import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { blocker } from '@/modules/blocker/src';
import { colors, radius, spacing } from '@/theme/tokens';

const icons = new Map<string, string | null>();

/** Decorative: the app's name always stands beside it. */
export function AppIcon({ packageName }: { packageName: string }) {
  const [icon, setIcon] = useState(icons.get(packageName) ?? null);
  useEffect(() => {
    let current = true;
    if (icons.has(packageName)) {
      setIcon(icons.get(packageName) ?? null);
      return;
    }
    setIcon(null);
    blocker.getAppIcon(packageName).then((next) => {
      icons.set(packageName, next);
      if (current) setIcon(next);
    });
    return () => {
      current = false;
    };
  }, [packageName]);

  return icon ? <Image source={{ uri: icon }} style={styles.icon} /> : <View style={[styles.icon, styles.placeholder]} />;
}

const styles = StyleSheet.create({
  icon: { width: spacing[8], height: spacing[8] },
  placeholder: { backgroundColor: colors.surface, borderRadius: radius.full },
});
