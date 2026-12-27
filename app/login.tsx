

import { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';

import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { colors, spacing } from '@/theme/tokens';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert(
        'Missing information',
        'Please enter your email and password.'
      );
      return;
    }

    Alert.alert(
      'Coming soon',
      'Account login will be connected later.'
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Button
          variant="text"
          onPress={() => router.back()}
        >
          ← Back
        </Button>

        <View style={styles.heading}>
          <Text variant="h1">Welcome back.</Text>
          <Text variant="body">
            Your attention is worth coming back to.
          </Text>
        </View>

        <View style={styles.form}>
          <Text variant="body">Email</Text>
          <TextInput
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor={colors.text2}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
          />

          <Text variant="body">Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor={colors.text2}
            secureTextEntry
            autoComplete="current-password"
            value={password}
            onChangeText={setPassword}
          />

          <Button onPress={handleLogin}>
            Log In
          </Button>
        </View>

        <Button
          variant="text"
          onPress={() => router.push('/signup')}
        >
          New here? Create an account
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[16],
    paddingBottom: spacing[8],
    gap: spacing[8],
  },
  heading: {
    gap: spacing[3],
    marginTop: spacing[8],
  },
  form: {
    gap: spacing[3],
    marginTop: spacing[6],
  },
  input: {
    backgroundColor: colors.surface,
    color: colors.text,
    borderWidth: 1,
    borderColor: '#343434',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
  },
});

