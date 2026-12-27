import { Image, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedProps, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSceneClock } from '@/hooks/useSceneClock';
import { easing, useEntranceProgress } from '@/theme/motion';
import { colors, layout, motion, sunrise } from '@/theme/tokens';

/**
 * The website's hero, drawn natively: the sun rises once over a lake, then clouds drift and people
 * pass by. The scenery comes from the website's own drawing code, made for a 412 px wide screen.
 */
const DESIGN_WIDTH = 412;
/** The scenery reaches past both edges. */
const OVERHANG = 60;
const LAKE = 124;
const SUN = 220;
const HALO = 1.7;
const RISE = 130;
const SETTLE_DELAY = 200;
const TAU = Math.PI * 2;

const FAR = { source: require('@/assets/sunrise/far.webp') as ImageSourcePropType, height: 39 };
const MID = { source: require('@/assets/sunrise/mid.webp') as ImageSourcePropType, height: 83, horizon: 65 };
const NEAR = { source: require('@/assets/sunrise/near.webp') as ImageSourcePropType, height: 105, lamp: { x: 164, y: 29 } };

/** `x`: share of the width at the start. `y`: share of the sky. `speed`: px a second. */
const CLOUDS = [
  { source: require('@/assets/sunrise/cloud0.webp') as ImageSourcePropType, width: 355, height: 128, x: 0.35, y: 0.5, speed: 6, opacity: 0.6 },
  { source: require('@/assets/sunrise/cloud1.webp') as ImageSourcePropType, width: 358, height: 129, x: -0.35, y: 0.62, speed: 4, opacity: 0.5 },
  { source: require('@/assets/sunrise/cloud2.webp') as ImageSourcePropType, width: 322, height: 116, x: 0.75, y: 0.7, speed: 8, opacity: 0.55 },
] as const;
const FRONT_CLOUD = { source: require('@/assets/sunrise/cloud3.webp') as ImageSourcePropType, width: 520, height: 120, x: 0.2, y: 0.76, speed: 5, opacity: 0.32 };

/** Repeatable, so the sky looks the same every time. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const random = seeded(7);
/** Three groups, each twinkling at its own pace. */
const STARS = [0, 1, 2].map(() =>
  Array.from({ length: 26 }, () => ({
    x: random(),
    y: Math.pow(random(), 1.35),
    size: 0.4 + random() * 1,
    opacity: 0.3 + random() * 0.6,
  })),
);

const REFLECTIONS = Array.from({ length: 14 }, (_, index) => index);

export function SunriseScene({ height }: { height: number }) {
  const { width } = useWindowDimensions();
  const clock = useSceneClock();
  const scale = width / DESIGN_WIDTH;
  const horizon = height - LAKE;
  const rise = useEntranceProgress({ duration: motion.duration.scene, delay: SETTLE_DELAY, easing: easing.weight });
  const settled = useEntranceProgress({ duration: motion.duration.scene, delay: 2 * motion.duration.scene, easing: easing.ui });

  const sunStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - rise.value) * RISE }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: rise.value }));
  const lampStyle = useAnimatedStyle(() => ({ opacity: settled.value }));
  const rippleStyle = useAnimatedStyle(() => ({
    opacity: rise.value,
    transform: [{ scaleX: 1 + 0.03 * Math.sin((clock.value * TAU) / 4.2) }],
  }));

  const scenery = { position: 'absolute', left: -OVERHANG * scale, width: (DESIGN_WIDTH + 2 * OVERHANG) * scale } as const;
  const sunBox = SUN * HALO;

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.scene]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <LinearGradient colors={sunrise.sky} locations={sunrise.skyStops} style={[styles.top, { height: horizon }]} />
      {STARS.map((stars, index) => (
        <Stars key={index} stars={stars} clock={clock} pace={0.7 + index * 0.5} width={width} height={horizon * 0.8} />
      ))}

      <Animated.View style={[styles.top, { height: horizon }, glowStyle]}>
        <Svg width={width} height={horizon}>
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="100%" r="100%" fx="50%" fy="100%">
              <Stop offset="0" stopColor={colors.ember} stopOpacity={0.5} />
              <Stop offset="0.4" stopColor={colors.horizon3} stopOpacity={0.24} />
              <Stop offset="1" stopColor={colors.horizon3} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={-width * 0.3} y={horizon * 0.25} width={width * 1.6} height={horizon * 0.75} fill="url(#glow)" />
        </Svg>
      </Animated.View>

      {CLOUDS.map((cloud, index) => (
        <Cloud key={index} cloud={cloud} clock={clock} width={width} sky={horizon} />
      ))}

      <View style={[styles.top, styles.clip, { height: horizon }]}>
        <Animated.View style={[{ position: 'absolute', left: (width - sunBox) / 2, top: horizon - sunBox / 2 }, sunStyle]}>
          <Svg width={sunBox} height={sunBox}>
            <Defs>
              <RadialGradient id="halo">
                <Stop offset={1 / HALO - 0.02} stopColor={colors.ember} stopOpacity={0.42} />
                <Stop offset="1" stopColor={colors.ember} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="sun" cx="50%" cy="30%" r="72%" fx="50%" fy="30%">
                {sunrise.sun.map((color, index) => (
                  <Stop key={color} offset={sunrise.sunStops[index]} stopColor={color} />
                ))}
              </RadialGradient>
            </Defs>
            <Circle cx={sunBox / 2} cy={sunBox / 2} r={sunBox / 2} fill="url(#halo)" />
            <Circle cx={sunBox / 2} cy={sunBox / 2} r={SUN / 2} fill="url(#sun)" />
          </Svg>
        </Animated.View>
      </View>

      <Cloud cloud={FRONT_CLOUD} clock={clock} width={width} sky={horizon} />
      <Image source={FAR.source} style={[scenery, { height: FAR.height * scale, top: horizon - FAR.height * scale }]} />

      <LinearGradient colors={[colors.plane, colors.bg]} style={[styles.lake, { top: horizon }]} />
      <Animated.View style={[styles.lake, { top: horizon }, rippleStyle]}>
        <Svg width={width} height={LAKE}>
          <Defs>
            <RadialGradient id="shine" cx="50%" cy="0%" r="75%" fx="50%" fy="0%">
              <Stop offset="0" stopColor={colors.text} stopOpacity={0.34} />
              <Stop offset="0.4" stopColor={colors.ember} stopOpacity={0.2} />
              <Stop offset="1" stopColor={colors.ember} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {REFLECTIONS.map((row) => (
            <Ellipse
              key={row}
              cx={width / 2}
              cy={4 + row * 7}
              rx={SUN * 0.8 * (1 - row / 26)}
              ry={2}
              fill="url(#shine)"
              opacity={1 - row / REFLECTIONS.length}
            />
          ))}
        </Svg>
      </Animated.View>
      <View style={[styles.horizon, { top: horizon }]} />

      <Walkers clock={clock} width={width} ground={horizon} />
      <Image source={MID.source} style={[scenery, { height: MID.height * scale, top: horizon - MID.horizon * scale }]} />
      <Image source={NEAR.source} style={[scenery, { height: NEAR.height * scale, bottom: 0 }]} />

      <Animated.View
        style={[
          styles.lamp,
          { left: (NEAR.lamp.x - OVERHANG) * scale - LAMP / 2, top: height - (NEAR.height - NEAR.lamp.y) * scale - LAMP / 2 },
          lampStyle,
        ]}
      >
        <Svg width={LAMP} height={LAMP}>
          <Defs>
            <RadialGradient id="lamp">
              <Stop offset="0" stopColor={sunrise.lamp} stopOpacity={0.8} />
              <Stop offset="0.3" stopColor={colors.ember} stopOpacity={0.25} />
              <Stop offset="1" stopColor={colors.ember} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={LAMP / 2} cy={LAMP / 2} r={LAMP / 2} fill="url(#lamp)" />
          <Rect x={LAMP / 2 - 1.5} y={LAMP / 2 - 2} width={3} height={4.5} fill={sunrise.lamp} />
        </Svg>
      </Animated.View>
      <LinearGradient colors={[colors.bgClear, colors.bg]} style={styles.fade} />
    </View>
  );
}

const LAMP = 76;

interface StarsProps {
  stars: (typeof STARS)[number];
  clock: SharedValue<number>;
  pace: number;
  width: number;
  height: number;
}

function Stars({ stars, clock, pace, width, height }: StarsProps) {
  const style = useAnimatedStyle(() => ({ opacity: 0.7 + 0.3 * Math.sin(clock.value * pace + pace * 5) }));
  return (
    <Animated.View style={[styles.top, style]}>
      <Svg width={width} height={height}>
        {stars.map(({ x, y, size, opacity }) => (
          <Circle key={x} cx={x * width} cy={y * height} r={size} fill={colors.text} opacity={opacity * (1 - y * y)} />
        ))}
      </Svg>
    </Animated.View>
  );
}

interface CloudProps {
  cloud: { source: ImageSourcePropType; width: number; height: number; x: number; y: number; speed: number; opacity: number };
  clock: SharedValue<number>;
  width: number;
  sky: number;
}

/** Drifts to the right and comes back in on the left. */
function Cloud({ cloud, clock, width, sky }: CloudProps) {
  const start = cloud.x * width + cloud.width;
  const track = width + cloud.width;
  const { speed } = cloud;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (start + clock.value * speed) % track }] }));
  return (
    <Animated.Image
      source={cloud.source}
      style={[
        styles.cloud,
        { left: -cloud.width, top: cloud.y * sky, width: cloud.width, height: cloud.height, opacity: cloud.opacity },
        style,
      ]}
    />
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const WALKERS_HEIGHT = 48;

/** `x`: share of the width at the start. `direction` 1 walks to the right. */
const PEOPLE = [
  { x: 0.12, direction: 1, speed: 15, size: 1, jogs: false },
  { x: 0.16, direction: 1, speed: 15, size: 0.9, jogs: false },
  { x: 0.7, direction: -1, speed: 19, size: 1.05, jogs: false },
  { x: 0.32, direction: 1, speed: 34, size: 0.95, jogs: true },
  { x: 0.9, direction: -1, speed: 12, size: 0.98, jogs: false },
  { x: 0.5, direction: 1, speed: 17, size: 0.82, jogs: false },
];

/** Stick figures as one path: two legs, a back, two arms and a head each. */
function walkersPath(seconds: number, width: number, ground: number) {
  'worklet';
  const margin = 40;
  const track = width + 2 * margin;
  let path = '';
  for (const { x, direction, speed, size, jogs } of PEOPLE) {
    const travelled = x * width + margin + direction * speed * seconds;
    const at = (((travelled % track) + track) % track) - margin;
    const phase = (at * direction) / (jogs ? 5 : 6.5) / size;
    const swing = Math.sin(phase) * (jogs ? 0.75 : 0.42);
    const leg = 12 * size;
    const hip = ground - leg + Math.abs(Math.sin(phase)) * 0.4 * size;
    const lean = (jogs ? 2.8 : 0.6) * size * direction;
    const neckX = at + lean;
    const neck = hip - 12.5 * size;
    const arm = 9 * size;
    const head = 3.4 * size;
    const headY = neck - head - 1;
    const line = (x1: number, y1: number, x2: number, y2: number) =>
      `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
    path += line(at, hip, at + Math.sin(swing) * leg, hip + Math.cos(swing) * leg);
    path += line(at, hip, at - Math.sin(swing) * leg, hip + Math.cos(swing) * leg);
    path += line(at, hip, neckX, neck);
    path += line(neckX, neck + 2, neckX - Math.sin(swing) * arm, neck + 2 + Math.cos(swing) * arm * (jogs ? 0.7 : 1));
    path += line(neckX, neck + 2, neckX + Math.sin(swing) * arm, neck + 2 + Math.cos(swing) * arm * (jogs ? 0.7 : 1));
    path += `M${(neckX - head).toFixed(1)} ${headY.toFixed(1)}a${head} ${head} 0 1 0 ${2 * head} 0a${head} ${head} 0 1 0 ${-2 * head} 0`;
  }
  return path;
}

function Walkers({ clock, width, ground }: { clock: SharedValue<number>; width: number; ground: number }) {
  const animatedProps = useAnimatedProps(() => ({ d: walkersPath(clock.value, width, WALKERS_HEIGHT - 1) }));
  return (
    <Svg width={width} height={WALKERS_HEIGHT} style={[styles.top, { top: ground - WALKERS_HEIGHT + 1 }]}>
      <AnimatedPath
        animatedProps={animatedProps}
        fill={sunrise.walker}
        stroke={sunrise.walker}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  scene: { overflow: 'hidden', backgroundColor: colors.bg },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  clip: { overflow: 'hidden' },
  lake: { position: 'absolute', left: 0, right: 0, height: LAKE },
  horizon: { position: 'absolute', left: 0, right: 0, height: layout.hairlineWidth, backgroundColor: colors.hairlineStrong },
  cloud: { position: 'absolute' },
  lamp: { position: 'absolute' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 28 },
});
