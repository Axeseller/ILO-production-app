

import { View, StyleSheet, StatusBar } from 'react-native';
import { router } from 'expo-router';

import { Sunrise } from '@/components/Sunrise';
import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { colors, spacing } from '@/theme/tokens';

export default function WelcomeScreen() {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text variant="eyebrow" color="text">
          P R O J E C T N O W
        </Text>
      </View>

      <View style={styles.content}>
        <Sunrise />

        <View style={styles.message}>
          <Text variant="h1" align="center">
            Wake up.
          </Text>

          <Text variant="h3" align="center">
            Take your attention back.
          </Text>

          <Text variant="body" align="center">
            Less scrolling. More living.
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          arrow
          onPress={() => router.push('/signup')}
        >
          Get Started
        </Button>

        <Button
          variant="text"
          onPress={() => router.push('/login')}
        >
          I already have an account
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[16],
    paddingBottom: spacing[8],
  },
  header: {
    alignItems: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing[6],
  },
  message: {
    alignItems: 'center',
    gap: spacing[3],
  },
  actions: {
    gap: spacing[2],
  },
});

