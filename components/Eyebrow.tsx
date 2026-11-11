import { Text } from './Text';

interface EyebrowProps {
  children: string;
  /** text2 instead of ember. */
  muted?: boolean;
}

export function Eyebrow({ children, muted = false }: EyebrowProps) {
  return (
    <Text variant="eyebrow" color={muted ? 'text2' : undefined}>
      {children}
    </Text>
  );
}
