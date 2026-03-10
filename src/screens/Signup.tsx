import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing } from '../theme/theme';
import InputField from '../components/InputField';
import PrimaryButton from '../components/PrimaryButton';
import { useAuth } from '../context/AuthContext';
import { validateEmail, validatePassword, validateDisplayName } from '../utils/validation';
import type { AuthStackParamList } from '../types';
import KeyboardScreen from '../components/KeyboardScreen';

type NavProp = StackNavigationProp<AuthStackParamList, 'Signup'>;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  scroll: {
    flex: 1,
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

export default function Signup() {
  const navigation = useNavigation<NavProp>();
  const { signUp, loading, error, clearError } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const isFormValid =
    validateDisplayName(displayName).valid &&
    validateEmail(email).valid &&
    validatePassword(password).valid;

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
    const nameResult = validateDisplayName(displayName);
    if (!nameResult.valid) {
      setFieldError(nameResult.error ?? 'Name is required');
      return;
    }
    await signUp(email, password, displayName.trim());
  }, [displayName, email, password, signUp, clearError]);

  return (
    <KeyboardScreen>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <Text style={styles.title}>Create account</Text>
          {(error || fieldError) ? (
            <Text style={styles.error}>
              {fieldError ?? error ?? 'Unable to sign up. Please try again.'}
            </Text>
          ) : null}
          <InputField
            label="Name"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Your name"
            autoCapitalize="words"
          />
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
            placeholder="At least 6 characters"
            secureTextEntry
          />
          <PrimaryButton
            title={loading ? 'Creating account…' : 'Sign up'}
            onPress={handleSubmit}
            disabled={loading || !isFormValid}
          />
          <Text
            style={styles.link}
            onPress={() => navigation.navigate('Login')}
          >
            Already have an account? Log in
          </Text>
        </View>
      </ScrollView>
    </KeyboardScreen>
  );
}
