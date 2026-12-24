import { TextField } from './TextField';

interface SearchFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  /** Also the accessible name. */
  placeholder: string;
}

export function SearchField({ value, onChangeText, placeholder }: SearchFieldProps) {
  return (
    <TextField
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      accessibilityLabel={placeholder}
      autoCapitalize="none"
      autoCorrect={false}
      returnKeyType="search"
    />
  );
}
