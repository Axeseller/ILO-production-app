import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { colors, layout, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface SearchFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  /** Also the accessible name. */
  placeholder: string;
}

export function SearchField({ value, onChangeText, placeholder }: SearchFieldProps) {
  const { type } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.text3}
      accessibilityLabel={placeholder}
      autoCapitalize="none"
      autoCorrect={false}
      returnKeyType="search"
      selectionColor={colors.ember}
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
    borderRadius: radius.button,
    color: colors.text,
  },
  focused: { borderColor: colors.ember },
});
