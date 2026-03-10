import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing } from '../theme/theme';
import Card from '../components/Card';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../hooks/useSubscription';
import type { RootStackParamList } from '../types';

type NavProp = StackNavigationProp<RootStackParamList>;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: spacing.xxl * 2,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    ...typography.h3,
    color: colors.accent,
    marginBottom: spacing.sm,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  error: {
    ...typography.body,
    color: colors.error,
    marginBottom: spacing.sm,
  },
  buttonSpacing: {
    marginTop: spacing.md,
  },
});

const Settings: React.FC = () => {
  const { user, signOut, loading, error } = useAuth();
  const uid = user?.id ?? null;
  const { isPremium, subscription } = useSubscription(uid);
  const navigation = useNavigation<NavProp>();

  const handleEditGoals = () => {
    navigation.navigate('GoalSetup');
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Settings</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Card>
          <Text style={styles.sectionLabel}>Account</Text>
          <Text style={styles.body}>
            Signed in as {user?.email ?? 'Unknown email'}
          </Text>
          <PrimaryButton
            title={loading ? 'Signing out…' : 'Sign out'}
            onPress={() => signOut()}
            disabled={loading}
            style={styles.buttonSpacing}
          />
        </Card>

        <Card>
          <Text style={styles.sectionLabel}>Goals</Text>
          <Text style={styles.body}>
            Adjust your calorie and macro targets by updating your goal setup.
          </Text>
          <SecondaryButton
            title="Edit goals"
            onPress={handleEditGoals}
            style={styles.buttonSpacing}
          />
        </Card>

        <Card>
          <Text style={styles.sectionLabel}>Notifications</Text>
          <Text style={styles.body}>
            Notification preferences will be available in a future update.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionLabel}>Subscription</Text>
          <Text style={styles.body}>
            {isPremium
              ? 'You are on a Premium plan.'
              : 'You are currently on the Free plan.'}
          </Text>
          {subscription?.status && (
            <Text style={styles.body}>Status: {subscription.status}</Text>
          )}
          <Text style={styles.body}>
            Upgrade to Premium will be available once billing integration is
            added. For now, all core features are available while we prepare the
            monetization flow.
          </Text>
        </Card>

        <Card>
          <Text style={styles.sectionLabel}>AI & analytics</Text>
          <Text style={styles.body}>
            Deeper AI insights and expanded analytics may become Premium
            features in the future, but your current AI Coach and Progress views
            will continue to work as part of the core experience.
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
};

export default Settings;

