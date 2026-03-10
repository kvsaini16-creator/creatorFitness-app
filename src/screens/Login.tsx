import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing } from '../theme/theme';
import InputField from '../components/InputField';
import PrimaryButton from '../components/PrimaryButton';
import { useAuth } from '../context/AuthContext';
import { validateEmail, validatePassword } from '../utils/validation';
import type { AuthStackParamList } from '../types';
import KeyboardScreen from '../components/KeyboardScreen';

type NavProp = StackNavigationProp<AuthStackParamList, 'Login'>;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  scroll: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  error: {
    ...typography.body,
    color: colors.error,
    marginBottom: spacing.sm,
  },
  link: {
    ...typography.body,
    color: colors.accent,
    marginTop: spacing.md,
    textAlign: 'center',
  },
});

export default function Login() {
  const navigation = useNavigation<NavProp>();
  const { signIn, loading, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const isFormValid =
    validateEmail(email).valid && validatePassword(password).valid;

  const handleSubmit = useCallback(async () => {
    clearError();
    setFieldError(null);
    const emailResult = validateEmail(email);
    if (!emailResult.valid) {
      setFieldError(emailResult.error ?? 'Invalid email');
      return;
    }
    const passwordResult = validatePassword(password);
    if (!passwordResult.valid) {
      setFieldError(passwordResult.error ?? 'Invalid password');
      return;
    }
    await signIn(email, password);
  }, [email, password, signIn, clearError]);

  return (
    <KeyboardScreen>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <Text style={styles.title}>Log in</Text>
          {(error || fieldError) ? (
            <Text style={styles.error}>
              {fieldError ?? error ?? 'Unable to log in. Please try again.'}
            </Text>
          ) : null}
          <InputField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <InputField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
          />
          <PrimaryButton
            title={loading ? 'Signing in…' : 'Log in'}
            onPress={handleSubmit}
            disabled={loading || !isFormValid}
          />
          <Text
            style={styles.link}
            onPress={() => navigation.navigate('Signup')}
          >
            Don’t have an account? Sign up
          </Text>
        </View>
      </ScrollView>
    </KeyboardScreen>
  );
}
