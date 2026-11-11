import type { ReactNode } from 'react';
import Svg, { G } from 'react-native-svg';

import { layout } from '@/theme/tokens';

export interface IconProps {
  color: string;
  size?: number;
}

const GRID = layout.icon.size;

/** 16-unit grid, round caps and joins. Stroke stays 1.3px at any rendered size. */
export function IconFrame({ color, size = GRID, children }: IconProps & { children: ReactNode }) {
  const strokeWidth = layout.icon.stroke * (GRID / size);
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${GRID} ${GRID}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <G fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        {children}
      </G>
    </Svg>
  );
}
