
import { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Alert,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { router } from 'expo-router';

import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { colors, spacing, radius } from '@/theme/tokens';

export default function SignUpScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function handleSignUp() {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert('Missing information', 'Please complete all fields.');
      return;
    }

    Alert.alert(
      'Preview mode',
      'Your form is ready! Account creation will be connected later.'
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Button variant="text" onPress={() => router.back()}>
          Back
        </Button>

        <View style={styles.heading}>
          <Text variant="eyebrow">PROJECTNOW</Text>
          <Text variant="h1">A fresh start.</Text>
          <Text variant="body">
            Create an account to begin your journey.
          </Text>
        </View>

        <View style={styles.form}>
          <Text variant="label">Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Your name"
            placeholderTextColor={colors.text3}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
          />

          <Text variant="label">Email address</Text>
          <TextInput
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor={colors.text3}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />

          <Text variant="label">Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={colors.text3}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
          />

          <Button onPress={handleSignUp}>
            Create Account
          </Button>
        </View>

        <Button variant="text" onPress={() => router.push('/login')}>
          Already have an account? Log in
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flexGrow: 1,
    padding: spacing[5],
    gap: spacing[8],
  },
  heading: {
    gap: spacing[3],
    marginTop: spacing[8],
  },
  form: {
    gap: spacing[3],
  },
  input: {
    backgroundColor: colors.surface,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: radius.button,
    minHeight: 48,
    paddingHorizontal: spacing[4],
    fontSize: 16,
  },
});
