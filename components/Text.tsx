import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { colors, type ColorName, type TypeVariant } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface TextProps extends RNTextProps {
  /** Omit only when nested inside another Text, to inherit its style. */
  variant?: TypeVariant;
  color?: ColorName;
  align?: TextStyle['textAlign'];
}

const HEADINGS: ReadonlySet<TypeVariant> = new Set(['h1', 'h2', 'h3']);

export function Text({ variant, color, align, style, ...rest }: TextProps) {
  const { type } = useTheme();
  return (
    <RNText
      accessibilityRole={variant && HEADINGS.has(variant) ? 'header' : undefined}
      {...rest}
      style={[variant && type[variant], color && { color: colors[color] }, align && { textAlign: align }, style]}
    />
  );
}
