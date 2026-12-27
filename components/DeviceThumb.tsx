import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

const BASE = require('@/assets/device/base.webp') as ImageSourcePropType;
const ON = require('@/assets/device/on.webp') as ImageSourcePropType;
const OFF = require('@/assets/device/off.webp') as ImageSourcePropType;

/** A small, still Focus Device. Decorative: its name stands beside it. */
export function DeviceThumb({ on }: { on: boolean }) {
  return (
    <View style={styles.thumb}>
      <Image source={BASE} style={styles.fill} />
      <Image source={on ? ON : OFF} style={styles.fill} />
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 84, height: 62 },
  fill: { position: 'absolute', width: 84, height: 62 },
});
