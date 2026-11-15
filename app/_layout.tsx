


import { Slot } from 'expo-router';
import { MotionProvider } from '@/theme/motion';

export default function RootLayout() {
  return (
    <MotionProvider>
      <Slot />
    </MotionProvider>
  );
}


