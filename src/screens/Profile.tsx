import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '../theme/theme';
import SecondaryButton from '../components/SecondaryButton';
import { useAuth } from '../context/AuthContext';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  email: {
    ...typography.body,
    color: colors.accent,
    marginBottom: spacing.xl,
  },
  error: {
    ...typography.body,
    color: colors.error,
    marginBottom: spacing.md,
  },
});

export default function Profile() {
  const { user, profile, signOut, loading, error } = useAuth();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {profile?.displayName ? (
        <Text style={styles.subtitle}>{profile.displayName}</Text>
      ) : null}
      {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
      <SecondaryButton title={loading ? 'Signing out…' : 'Sign out'} onPress={() => signOut()} disabled={loading} />
    </View>
  );
}
