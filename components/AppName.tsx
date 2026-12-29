import { Text } from './Text';

interface AppNameProps {
  packageName: string;
  label: string;
  /** Large for a screen's heading. */
  variant?: 'label' | 'h1';
}

export function AppName({ label, variant = 'label' }: AppNameProps) {
  return (
    <Text variant={variant} numberOfLines={2}>
      {label}
    </Text>
  );
}
