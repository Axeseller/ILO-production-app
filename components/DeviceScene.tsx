import { useEffect } from 'react';
import { StyleSheet, View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSceneClock } from '@/hooks/useSceneClock';
import { easing, useMotion } from '@/theme/motion';
import { colors, layout, motion, tileColors } from '@/theme/tokens';

/** The website's model, rendered part by part from the same angle. */
const PARTS = {
  base: require('@/assets/device/base.webp') as ImageSourcePropType,
  board: require('@/assets/device/board.webp') as ImageSourcePropType,
  off: require('@/assets/device/off.webp') as ImageSourcePropType,
  on: require('@/assets/device/on.webp') as ImageSourcePropType,
};
const PART = { width: 300, height: 220 };
/** How far each part moves when the device is taken apart. */
const APART = { base: 62, board: 2, shell: -92 };

const WIDTH = 380;
const HEIGHT = 340;
const CENTER = { x: WIDTH / 2, y: 178 };
const FLOOR = 292;
const TILE = 40;
const ORBIT = 158;
const TAU = Math.PI * 2;

/** Invented glyphs, not brands. `rest`: where the tile lies while the Focus Device is near. */
const TILES = [
  { glyph: 'M3 7a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM6 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0', height: -58, rest: { x: 34, turn: -24 } },
  { glyph: 'M7 4v10l7-5z', height: 12, rest: { x: 92, turn: 14 } },
  { glyph: 'M4 5h10v7H8l-4 3z', height: -30, rest: { x: 152, turn: -9 } },
  { glyph: 'M10 3v8.5a2.5 2.5 0 1 1-2.5-2.5M10 3c0 2 1.5 3.5 4 3.5', height: 36, rest: { x: 226, turn: 20 } },
  { glyph: 'M3 6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7 7l4 2-4 2z', height: -74, rest: { x: 286, turn: -16 } },
  { glyph: 'M3 9a6 6 0 1 0 12 0 6 6 0 1 0-12 0h12M9 3c2 2 2 10 0 12M9 3c-2 2-2 10 0 12', height: -8, rest: { x: 344, turn: 10 } },
];
const SPARKS = Array.from({ length: 16 }, (_, index) => index);

interface DeviceSceneProps {
  /** Connected: its light is on. */
  on: boolean;
  /** The phone is near, so the apps lie still. */
  near: boolean;
  /** Taken apart. */
  open?: boolean;
  width: number;
}

/** The Focus Device with apps floating around it. They drop and turn grey once it is near. */
export function DeviceScene({ on, near, open = false, width }: DeviceSceneProps) {
  const { t } = useTranslation();
  const { paused } = useMotion();
  const clock = useSceneClock();
  const apart = useSharedValue(open ? 1 : 0);
  const down = useSharedValue(near ? 1 : 0);
  const scale = width / WIDTH;

  useEffect(() => {
    apart.value = withTiming(open ? 1 : 0, { duration: paused ? 0 : motion.duration.scene, easing: easing.weight });
  }, [open, paused, apart]);
  useEffect(() => {
    down.value = withTiming(near ? 1 : 0, { duration: paused ? 0 : motion.duration.scene, easing: easing.weight });
  }, [near, paused, down]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: down.value,
    transform: [{ scale: 0.2 + 0.8 * down.value }],
  }));

  return (
    <View
      style={{ width, height: HEIGHT * scale }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('device.picture')}
    >
      <View style={[styles.stage, { transform: [{ scale }] }]}>
        <Svg width={WIDTH} height={HEIGHT} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="floor">
              <Stop offset="0" stopColor={colors.ember} stopOpacity={0.3} />
              <Stop offset="0.5" stopColor={colors.horizon2} stopOpacity={0.3} />
              <Stop offset="1" stopColor={colors.horizon2} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={CENTER.x} cy={FLOOR - 30} rx={WIDTH / 2} ry={76} fill="url(#floor)" />
        </Svg>
        <Animated.View style={[StyleSheet.absoluteFill, ringStyle]}>
          <Svg width={WIDTH} height={HEIGHT}>
            <Ellipse
              cx={CENTER.x}
              cy={CENTER.y + 46}
              rx={ORBIT}
              ry={52}
              fill={colors.emberSoft}
              stroke={colors.ember}
              strokeWidth={layout.hairlineWidth}
            />
          </Svg>
        </Animated.View>

        <Part source={PARTS.base} apart={apart} by={APART.base} />
        <Part source={PARTS.board} apart={apart} by={APART.board} />
        <Part source={on || open ? PARTS.on : PARTS.off} apart={apart} by={APART.shell} />
        {SPARKS.map((index) => (
          <Spark key={index} index={index} clock={clock} apart={apart} />
        ))}
        {TILES.map((_, index) => (
          <Tile key={index} index={index} clock={clock} down={down} />
        ))}
      </View>
    </View>
  );
}

function Part({ source, apart, by }: { source: ImageSourcePropType; apart: SharedValue<number>; by: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: apart.value * by }] }));
  // Above the tiles that pass behind it.
  return <Animated.Image source={source} style={[styles.part, style]} />;
}

function Tile({ index, clock, down }: { index: number; clock: SharedValue<number>; down: SharedValue<number> }) {
  const { glyph, height, rest } = TILES[index]!;
  const style = useAnimatedStyle(() => {
    const angle = clock.value * 0.38 + (index * TAU) / TILES.length;
    const depth = Math.cos(angle);
    const float = {
      x: CENTER.x + Math.sin(angle) * ORBIT,
      y: CENTER.y + height + depth * 40 + Math.sin(clock.value * 1.4 + index * 1.7) * 7,
      size: 0.93 + depth * 0.15,
      turn: Math.sin(clock.value * 0.9 + index) * 6,
    };
    const fallen = down.value;
    const mix = (from: number, to: number) => from + (to - from) * fallen;
    return {
      zIndex: depth > 0 || fallen > 0.5 ? 3 : 1,
      transform: [
        { translateX: mix(float.x, rest.x) - TILE / 2 },
        { translateY: mix(float.y, FLOOR + (index % 2) * 12) - TILE / 2 },
        { rotateZ: `${mix(float.turn, rest.turn)}deg` },
        { scale: mix(float.size, 0.85) },
      ],
    };
  });
  const greyStyle = useAnimatedStyle(() => ({ opacity: down.value }));

  return (
    <Animated.View style={[styles.tile, { backgroundColor: tileColors[index] }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.grey, greyStyle]} />
      <Svg width={18} height={18} style={styles.glyph}>
        <Path d={glyph} fill="none" stroke={colors.text} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

const SPARK = 14;

/** Rises from the circuit board while the device is apart. */
function Spark({ index, clock, apart }: { index: number; clock: SharedValue<number>; apart: SharedValue<number> }) {
  const star = index % 2 === 0;
  const color = index % 3 === 0 ? colors.text : colors.ember;
  const side = Math.sin(index * 2.4);
  const life = 1.6 + (index % 5) * 0.3;
  const style = useAnimatedStyle(() => {
    const age = ((clock.value + index * 0.37) % life) / life;
    return {
      opacity: Math.sin(Math.PI * age) * apart.value,
      transform: [
        { translateX: CENTER.x + side * (76 + age * 34) - SPARK / 2 },
        { translateY: CENTER.y + Math.cos(index * 1.9) * 16 - age * 84 - SPARK / 2 },
      ] satisfies ViewStyle['transform'],
    };
  });
  return (
    <Animated.View style={[styles.spark, style]}>
      <Svg width={SPARK} height={SPARK}>
        {star && <Path d={`M0 ${SPARK / 2}H${SPARK}M${SPARK / 2} 0V${SPARK}`} stroke={color} strokeWidth={0.9} />}
        {star ? <Rect x={SPARK / 2 - 1} y={SPARK / 2 - 1} width={2} height={2} fill={color} /> : <Circle cx={SPARK / 2} cy={SPARK / 2} r={1.6} fill={color} />}
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: { width: WIDTH, height: HEIGHT, transformOrigin: 'top left' },
  part: {
    position: 'absolute',
    zIndex: 2,
    left: CENTER.x - PART.width / 2,
    top: CENTER.y - PART.height / 2,
    width: PART.width,
    height: PART.height,
  },
  tile: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: TILE,
    height: TILE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    overflow: 'hidden',
  },
  glyph: { zIndex: 1 },
  grey: { backgroundColor: colors.raised2 },
  spark: { position: 'absolute', zIndex: 2, left: 0, top: 0 },
});
