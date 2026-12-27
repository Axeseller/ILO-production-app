import { useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { colors, layout, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type TextFieldProps = Omit<TextInputProps, 'style' | 'onFocus' | 'onBlur'> & { accessibilityLabel: string };

export function TextField(props: TextFieldProps) {
  const { type } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      placeholderTextColor={colors.text3}
      selectionColor={colors.ember}
      {...props}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[styles.field, { fontFamily: type.body.fontFamily, fontSize: type.body.fontSize }, focused && styles.focused]}
    />
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: layout.control.primary,
    paddingHorizontal: spacing[4],
    borderWidth: layout.hairlineWidth,
    borderColor: colors.hairlineStrong,
    backgroundColor: colors.raised,
    borderRadius: radius.field,
    color: colors.text,
  },
  focused: { borderColor: colors.ember },
});
