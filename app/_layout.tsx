import '@/i18n';

import { useEffect } from 'react';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Inter_500Medium, Inter_600SemiBold, useFonts } from '@expo-google-fonts/inter';

import { MotionProvider } from '@/theme/motion';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_500Medium,
    Inter_600SemiBold,
  });

  // A failed font load falls back to the system font instead of holding the splash forever.
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <MotionProvider>
      <Slot />
    </MotionProvider>
  );
}
