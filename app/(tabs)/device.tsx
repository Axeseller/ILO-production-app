import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { DeviceScene } from '@/components/DeviceScene';
import { FocusDevicePanel } from '@/components/FocusDevicePanel';
import { Screen } from '@/components/Screen';
import { StatusLine } from '@/components/StatusLine';
import { Text } from '@/components/Text';
import { useBlockerState } from '@/hooks/useBlockerState';
import { useDeviceStatus } from '@/hooks/useDeviceStatus';
import { spacing } from '@/theme/tokens';

export default function DeviceScreen() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { state, refresh } = useBlockerState();
  const { connected, text } = useDeviceStatus(state);
  const [open, setOpen] = useState(false);

  return (
    <Screen
      inTabs
      hero={
        <View style={{ paddingTop: insets.top + spacing[4] }}>
          <DeviceScene on={connected} near={connected && (state?.inRange ?? false)} open={open} width={width} />
          <View style={styles.heading}>
            <View style={styles.name}>
              <Text variant="h1">{t('device.title')}</Text>
              <StatusLine on={connected} text={text} />
            </View>
            <Button variant="toggle" pressed={open} onPress={() => setOpen(!open)} style={styles.start}>
              {t(open ? 'device.close' : 'device.lookInside')}
            </Button>
          </View>
        </View>
      }
    >
      {state && <FocusDevicePanel state={state} refresh={refresh} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: spacing[4], paddingHorizontal: spacing[5], paddingBottom: spacing[3] },
  name: { gap: spacing[2] },
  start: { alignSelf: 'flex-start' },
});
