import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing } from '../theme/theme';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import type { AuthStackParamList } from '../types';

type NavProp = StackNavigationProp<AuthStackParamList, 'Onboarding'>;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  title: {
    ...typography.h1,
    marginBottom: spacing.md,
    color: colors.accent,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  buttons: {
    width: '100%',
    maxWidth: 320,
  },
});

export default function Onboarding() {
  const navigation = useNavigation<NavProp>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to GymApp</Text>
      <Text style={styles.subtitle}>
        Track your calories, workouts, and progress with a premium experience.
      </Text>
      <View style={styles.buttons}>
        <PrimaryButton title="Get started" onPress={() => navigation.navigate('Signup')} />
        <SecondaryButton title="I already have an account" onPress={() => navigation.navigate('Login')} />
      </View>
    </View>
  );
}
