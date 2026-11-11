import { StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ArrowRightIcon } from './icons';
import { FocusablePressable } from './FocusablePressable';
import { easing, useMotion } from '@/theme/motion';
import { colors, layout, motion, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export type ButtonVariant = 'primary' | 'toggle' | 'pill' | 'text';

interface Palette {
  fill: string;
  border: string;
  label: string;
}

const PALETTES: Record<ButtonVariant, { rest: Palette; active: Palette }> = {
  primary: {
    rest: { fill: colors.text, border: colors.text, label: colors.bg },
    active: { fill: colors.text2, border: colors.text2, label: colors.bg },
  },
  toggle: {
    rest: { fill: colors.transparent, border: colors.hairlineStrong, label: colors.text },
    active: { fill: colors.emberSoft, border: colors.ember, label: colors.text },
  },
  pill: {
    rest: { fill: colors.transparent, border: colors.hairlineStrong, label: colors.text },
    active: { fill: colors.transparent, border: colors.text2, label: colors.text },
  },
  text: {
    rest: { fill: colors.transparent, border: colors.transparent, label: colors.text },
    active: { fill: colors.transparent, border: colors.transparent, label: colors.text2 },
  },
};

/** 150ms color-only press feedback. A selected toggle rests in its active palette. */
export function usePressFeedback(variant: ButtonVariant, selected = false) {
  const { paused } = useMotion();
  const press = useSharedValue(0);
  const { active } = PALETTES[variant];
  const rest = selected ? active : PALETTES[variant].rest;

  const animateTo = (value: number) => {
    press.value = withTiming(value, { duration: paused ? 0 : motion.duration.ui, easing: easing.ui });
  };
  const containerStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(press.value, [0, 1], [rest.fill, active.fill]),
    borderColor: interpolateColor(press.value, [0, 1], [rest.border, active.border]),
  }));
  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(press.value, [0, 1], [rest.label, active.label]),
  }));
  const nudgeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: press.value * motion.nudge }] }));

  return { onPressIn: () => animateTo(1), onPressOut: () => animateTo(0), containerStyle, labelStyle, nudgeStyle };
}

interface ButtonProps extends Omit<PressableProps, 'children' | 'style' | 'onPressIn' | 'onPressOut'> {
  children: string;
  variant?: ButtonVariant;
  /** Forward-action arrow. Primary only. */
  arrow?: boolean;
  /** Toggle on/off state. */
  pressed?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ children, variant = 'primary', arrow = false, pressed = false, style, ...rest }: ButtonProps) {
  const { type } = useTheme();
  const feedback = usePressFeedback(variant, pressed);
  const isToggle = variant === 'toggle';

  return (
    <FocusablePressable
      accessibilityRole="button"
      accessibilityState={isToggle ? { selected: pressed, disabled: !!rest.disabled } : { disabled: !!rest.disabled }}
      hitSlop={variant === 'pill' ? PILL_HIT_SLOP : undefined}
      focusRadius={variant === 'pill' ? radius.full : radius.button}
      {...rest}
      onPressIn={feedback.onPressIn}
      onPressOut={feedback.onPressOut}
      style={style}
    >
      <Animated.View style={[styles.base, styles[variant], feedback.containerStyle]}>
        <Animated.Text style={[type.label, variant === 'text' && styles.underline, feedback.labelStyle]}>
          {children}
        </Animated.Text>
        {arrow && variant === 'primary' && (
          <Animated.View style={feedback.nudgeStyle}>
            <ArrowRightIcon color={colors.bg} />
          </Animated.View>
        )}
      </Animated.View>
    </FocusablePressable>
  );
}

const PILL_HIT_SLOP = (layout.tapTarget - layout.control.pill) / 2;

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    borderWidth: layout.hairlineWidth,
  },
  primary: { minHeight: layout.control.primary, paddingHorizontal: spacing[5], borderRadius: radius.button },
  toggle: { minHeight: layout.control.toggle, paddingHorizontal: spacing[4], borderRadius: radius.button },
  pill: { minHeight: layout.control.pill, paddingHorizontal: spacing[4], borderRadius: radius.full },
  text: { minHeight: layout.tapTarget, paddingHorizontal: 0, borderWidth: 0 },
  underline: { textDecorationLine: 'underline' },
});