import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Button } from './Button';
import { Text } from './Text';
import { easing, useMotion } from '@/theme/motion';
import { colors, layout, motion, radius, spacing } from '@/theme/tokens';

export type Turn = 'turn' | 'turnAgain' | 'faceDown';

const STAGE = 200;
const PHONE = { width: 76, height: 148 };
const PERSPECTIVE = 600;
const PAUSE_MS = 600;
/** Degrees the phone already lies at when the step begins. */
const FROM: Record<Turn, number> = { turn: 0, turnAgain: 90, faceDown: 180 };
/** Clockwise quarter of a circle around the phone, from the top to the right, with an arrowhead. */
const QUARTER = 'M100 8 A92 92 0 0 1 192 100 M184 90 L192 100 L199 89';

/**
 * Shows a calibration step from above: where the phone lies now (outline) and how it should end up.
 * Plays twice, then rests on the end position.
 */
export function PhoneTurn({ turn }: { turn: Turn }) {
  const { t } = useTranslation();
  const { paused } = useMotion();
  const [round, setRound] = useState(0);
  const progress = useSharedValue(paused ? 1 : 0);
  const from = FROM[turn];
  const flips = turn === 'faceDown';

  useEffect(() => {
    cancelAnimation(progress);
    if (paused) {
      progress.value = 1;
      return;
    }
    const move = withTiming(1, { duration: motion.duration.scene, easing: easing.weight });
    const back = withTiming(0, { duration: motion.duration.hover, easing: easing.ui });
    progress.value = 0;
    progress.value = withDelay(PAUSE_MS, withSequence(move, withDelay(PAUSE_MS, back), withDelay(PAUSE_MS, move)));
    return () => cancelAnimation(progress);
  }, [paused, round, turn, progress]);

  const phoneStyle = useAnimatedStyle(() => ({
    transform: flips
      ? [{ perspective: PERSPECTIVE }, { rotateZ: `${from}deg` }, { rotateY: `${progress.value * 180}deg` }]
      : [{ rotateZ: `${from + progress.value * 90}deg` }],
  }));
  // The side facing up changes halfway, when the phone stands on its edge.
  const frontStyle = useAnimatedStyle(() => ({ opacity: flips && progress.value > 0.5 ? 0 : 1 }));
  const backStyle = useAnimatedStyle(() => ({ opacity: flips && progress.value > 0.5 ? 1 : 0 }));

  return (
    <View style={styles.group}>
      <View style={styles.stage} accessible accessibilityRole="image" accessibilityLabel={t(`calibrate.picture.${turn}`)}>
        <View style={[styles.phone, styles.ghost, { transform: [{ rotateZ: `${from}deg` }] }]} />
        {!flips && (
          <Svg
            width={STAGE}
            height={STAGE}
            style={[StyleSheet.absoluteFill, { transform: [{ rotateZ: `${from}deg` }] }]}
          >
            <Path
              d={QUARTER}
              fill="none"
              stroke={colors.ember}
              strokeWidth={layout.focusRing.width}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        )}
        <Animated.View style={[styles.phone, phoneStyle]}>
          <Animated.View style={[styles.side, styles.front, frontStyle]}>
            <View style={styles.camera} />
            <View style={styles.homeBar} />
          </Animated.View>
          <Animated.View style={[styles.side, styles.back, backStyle]}>
            <View style={styles.cameraBar} />
          </Animated.View>
        </Animated.View>
      </View>
      <Text variant="caption" align="center">
        {t('calibrate.picture.hint')}
      </Text>
      {!paused && (
        <Button variant="text" onPress={() => setRound((current) => current + 1)} style={styles.replay}>
          {t('calibrate.picture.replay')}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[2] },
  stage: { width: STAGE, height: STAGE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  phone: { position: 'absolute', width: PHONE.width, height: PHONE.height },
  ghost: {
    borderWidth: layout.hairlineWidth,
    borderStyle: 'dashed',
    borderColor: colors.text3,
    borderRadius: radius.photo,
  },
  side: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing[2],
    borderWidth: layout.focusRing.width,
    borderColor: colors.text,
    borderRadius: radius.photo,
  },
  front: { backgroundColor: colors.surface },
  back: { backgroundColor: colors.horizon2 },
  camera: { width: spacing[2], height: spacing[2], borderRadius: radius.full, backgroundColor: colors.ember },
  homeBar: { width: spacing[6], height: layout.focusRing.width, borderRadius: radius.full, backgroundColor: colors.text2 },
  cameraBar: {
    width: PHONE.width - spacing[6],
    height: spacing[4],
    marginTop: spacing[2],
    borderWidth: layout.focusRing.width,
    borderColor: colors.text,
    borderRadius: radius.full,
  },
  replay: { alignSelf: 'center' },
});
