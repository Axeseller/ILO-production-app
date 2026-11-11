import { useState } from 'react';
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { colors, layout } from '@/theme/tokens';

interface FocusablePressableProps extends Omit<PressableProps, 'style'> {
  /** Corner radius of the control; the ring follows it. */
  focusRadius: number;
  style?: StyleProp<ViewStyle>;
}

const RING_INSET = layout.focusRing.width + layout.focusRing.offset;

/** Pressable that draws the 2px ember focus ring at a 3px offset on keyboard / accessibility focus. */
export function FocusablePressable({ focusRadius, onFocus, onBlur, children, ...rest }: FocusablePressableProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      {...rest}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
    >
      {(state) => (
        <>
          {typeof children === 'function' ? children(state) : children}
          {focused && <View style={[styles.ring, { borderRadius: focusRadius + RING_INSET }]} />}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ring: {
    position: 'absolute',
    top: -RING_INSET,
    right: -RING_INSET,
    bottom: -RING_INSET,
    left: -RING_INSET,
    borderWidth: layout.focusRing.width,
    borderColor: colors.ember,
    pointerEvents: 'none',
  },
});
