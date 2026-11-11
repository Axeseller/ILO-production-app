import { useMemo } from 'react';
import { useWindowDimensions, type TextStyle } from 'react-native';

import { colors, fontFamily, layout, motion, radius, spacing, typeScale, type TypeSpec, type TypeVariant } from './tokens';

type TypeStyles = Record<TypeVariant, TextStyle>;

function resolveSize(size: TypeSpec['size'], windowWidth: number) {
  if (typeof size === 'number') return size;
  return Math.round(Math.min(size.max, Math.max(size.min, windowWidth * size.vw)));
}

function toTextStyle(spec: TypeSpec, windowWidth: number): TextStyle {
  const fontSize = resolveSize(spec.size, windowWidth);
  return {
    fontFamily: fontFamily[spec.weight],
    fontSize,
    lineHeight: Math.round(fontSize * spec.lineHeight),
    letterSpacing: (spec.tracking ?? 0) * fontSize,
    color: colors[spec.color],
    textTransform: spec.uppercase ? 'uppercase' : 'none',
    fontVariant: spec.tabular ? ['tabular-nums'] : undefined,
  };
}

function resolveType(windowWidth: number) {
  const entries = Object.entries(typeScale).map(([name, spec]) => [name, toTextStyle(spec, windowWidth)]);
  return Object.fromEntries(entries) as TypeStyles;
}

/** Theme tokens with fluid type resolved for the current window width. */
export function useTheme() {
  const { width } = useWindowDimensions();
  return useMemo(() => ({ colors, spacing, radius, layout, motion, type: resolveType(width) }), [width]);
}

export type Theme = ReturnType<typeof useTheme>;
