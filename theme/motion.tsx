import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Easing as JsEasing } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { motion } from './tokens';

export const easing = {
  ui: Easing.bezier(...motion.easing.ui),
  weight: Easing.bezier(...motion.easing.weight),
};

interface MotionContextValue {
  /** True when the user paused motion or the OS asks for reduced motion. */
  paused: boolean;
  reduceMotion: boolean;
  userPaused: boolean;
  togglePaused: () => void;
}

const MotionContext = createContext<MotionContextValue | null>(null);

function useSystemReduceMotion() {
  const [enabled, setEnabled] = useState(useReducedMotion());
  useEffect(() => {
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setEnabled);
    return () => subscription.remove();
  }, []);
  return enabled;
}

/** Holds the session-wide pause state. Not persisted: it lasts for the app session. */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [userPaused, setUserPaused] = useState(false);
  const reduceMotion = useSystemReduceMotion();
  const togglePaused = useCallback(() => setUserPaused((current) => !current), []);

  const value = useMemo(
    () => ({ paused: userPaused || reduceMotion, reduceMotion, userPaused, togglePaused }),
    [userPaused, reduceMotion, togglePaused],
  );
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

export function useMotion() {
  const context = useContext(MotionContext);
  if (!context) throw new Error('useMotion must be used inside <MotionProvider>.');
  return context;
}

interface EntranceOptions {
  duration: number;
  delay?: number;
  easing: typeof easing.weight;
}

/**
 * A 0 -> 1 progress value that plays once on mount. When motion is paused
 * (now or later) it jumps to 1, the resting frame, and never replays.
 */
export function useEntranceProgress({ duration, delay = 0, easing: curve }: EntranceOptions) {
  const { paused } = useMotion();
  const progress = useSharedValue(paused ? 1 : 0);

  useEffect(() => {
    if (paused) {
      cancelAnimation(progress);
      progress.value = 1;
      return;
    }
    progress.value = withDelay(delay, withTiming(1, { duration, easing: curve }));
  }, [paused, delay, duration, curve, progress]);

  return progress;
}

/** Fade in + 12px rise. Only the first `maxItems` indexes are staggered. */
export function useReveal(index = 0) {
  const step = Math.min(index, motion.reveal.maxItems - 1);
  const progress = useEntranceProgress({
    duration: motion.duration.reveal,
    delay: step * motion.reveal.stagger,
    easing: easing.weight,
  });

  return useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * motion.reveal.distance }],
  }));
}

const countUpEasing = JsEasing.bezier(...motion.easing.weight);

/** Counts from 0 to `target` once on mount; shows the target directly when paused. */
export function useCountUp(target: number | undefined) {
  const { paused } = useMotion();
  const [value, setValue] = useState(paused ? target : 0);
  const hasSettled = useRef(false);

  useEffect(() => {
    if (target === undefined || paused || hasSettled.current) {
      hasSettled.current = true;
      setValue(target);
      return;
    }
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min((Date.now() - start) / motion.duration.countUp, 1);
      setValue(target * countUpEasing(t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else hasSettled.current = true;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, paused]);

  return value;
}
