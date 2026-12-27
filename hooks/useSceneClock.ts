import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';

import { useMotion } from '@/theme/motion';

/** Longer gaps, such as after a pause, count as one frame, so nothing jumps. */
const LONGEST_FRAME_MS = 50;

/** Seconds a scene has been playing. Stands still while motion is paused or the screen is not in view. */
export function useSceneClock() {
  const { paused } = useMotion();
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const seconds = useSharedValue(0);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => {
    const changes = AppState.addEventListener('change', (next) => setActive(next === 'active'));
    return () => changes.remove();
  }, []);

  const frames = useFrameCallback(({ timeSincePreviousFrame }) => {
    seconds.value += Math.min(timeSincePreviousFrame ?? 0, LONGEST_FRAME_MS) / 1000;
  }, false);
  const running = focused && active && !paused;
  useEffect(() => {
    frames.setActive(running);
    return () => frames.setActive(false);
  }, [frames, running]);

  return seconds;
}
