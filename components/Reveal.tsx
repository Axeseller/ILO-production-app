import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { useReveal } from '@/theme/motion';

interface RevealProps {
  /** Position in the stagger sequence; only the first three are staggered. */
  index?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function Reveal({ index = 0, style, children }: RevealProps) {
  const revealStyle = useReveal(index);
  return <Animated.View style={[style, revealStyle]}>{children}</Animated.View>;
}
