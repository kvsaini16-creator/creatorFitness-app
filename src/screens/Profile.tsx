import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing } from '../theme/theme';
import SecondaryButton from '../components/SecondaryButton';
import PrimaryButton from '../components/PrimaryButton';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import { useProfileData } from '../hooks/useProfileData';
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
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  email: {
    ...typography.body,
    color: colors.accent,
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    ...typography.h3,
    color: colors.accent,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  error: {
    ...typography.body,
    color: colors.error,
    marginBottom: spacing.sm,
  },
  chipLink: {
    marginTop: spacing.sm,
  },
  chipLinkText: {
    ...typography.body,
    color: colors.accent,
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  buttonHalf: {
    flex: 1,
  },
});

export default function Profile() {
  const { user, profile, signOut, loading, error } = useAuth();
  const navigation = useNavigation<NavProp>();
  const uid = user?.id ?? null;
  const { summary, isLoading: profileLoading } = useProfileData(uid);
  const { isPremium } = useSubscription(uid);

  const displayName = profile?.displayName?.trim() || 'Welcome back';
  const email = user?.email ?? profile?.email ?? null;

  const handleEditGoals = () => {
    navigation.getParent()?.navigate('GoalSetup');
  };

  const handleOpenSettings = () => {
    navigation.getParent()?.navigate('Settings');
  };

  const goalSubtitle = summary.hasGoal
    ? summary.goalTypeLabel
      ? summary.goalTypeLabel.charAt(0).toUpperCase() +
        summary.goalTypeLabel.slice(1)
      : 'Goal configured'
    : 'No goal set yet';

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Profile</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Text style={styles.subtitle}>{displayName}</Text>
        {email ? <Text style={styles.email}>{email}</Text> : null}

        <Card>
          <Text style={styles.sectionLabel}>Goal summary</Text>
          <Text style={styles.subtitle}>{goalSubtitle}</Text>
          {summary.activityLevelLabel ? (
            <Text style={styles.subtitle}>
              Activity: {summary.activityLevelLabel.replace(/_/g, ' ')}
            </Text>
          ) : null}
          {summary.currentWeightKg != null || summary.targetWeightKg != null ? (
            <Text style={styles.subtitle}>
              {summary.currentWeightKg != null
                ? `Current: ${summary.currentWeightKg.toFixed(1)} kg`
                : ''}
              {summary.currentWeightKg != null && summary.targetWeightKg != null
                ? '   •   '
                : ''}
              {summary.targetWeightKg != null
                ? `Target: ${summary.targetWeightKg.toFixed(1)} kg`
                : ''}
            </Text>
          ) : null}
          {!summary.hasGoal && !profileLoading ? (
            <TouchableOpacity style={styles.chipLink} onPress={handleEditGoals}>
              <Text style={styles.chipLinkText}>Set up your goals</Text>
            </TouchableOpacity>
          ) : null}
        </Card>

        <Card>
          <Text style={styles.sectionLabel}>Targets</Text>
          <View style={styles.row}>
            <StatCard
              label="Calories / day"
              value={summary.calorieTarget ?? '—'}
              unit={summary.calorieTarget != null ? 'kcal' : undefined}
            />
            <StatCard
              label="Protein"
              value={summary.macroTargets.protein ?? '—'}
              unit={summary.macroTargets.protein != null ? 'g' : undefined}
            />
            <StatCard
              label="Carbs"
              value={summary.macroTargets.carbs ?? '—'}
              unit={summary.macroTargets.carbs != null ? 'g' : undefined}
            />
            <StatCard
              label="Fats"
              value={summary.macroTargets.fats ?? '—'}
              unit={summary.macroTargets.fats != null ? 'g' : undefined}
            />
          </View>
        </Card>

        <Card>
          <Text style={styles.sectionLabel}>Recent stats</Text>
          <View style={styles.row}>
            <StatCard
              label="Calories today"
              value={summary.stats.caloriesToday ?? '—'}
              unit={summary.stats.caloriesToday != null ? 'kcal' : undefined}
            />
            <StatCard
              label="Workouts (last 7 days)"
              value={summary.stats.workoutsLast7}
            />
            <StatCard
              label="Latest weight"
              value={
                summary.stats.latestWeightKg != null
                  ? summary.stats.latestWeightKg.toFixed(1)
                  : '—'
              }
              unit={summary.stats.latestWeightKg != null ? 'kg' : undefined}
            />
          </View>
        </Card>

        <Card>
          <Text style={styles.sectionLabel}>Plan</Text>
          <Text style={styles.subtitle}>
            {isPremium ? 'Current plan: Premium' : 'Current plan: Free'}
          </Text>
          {!isPremium && (
            <Text style={styles.subtitle}>
              Upgrade to Premium in a future update to unlock deeper analytics
              and advanced AI insights. (Coming soon)
            </Text>
          )}
        </Card>

        <View style={styles.buttonsRow}>
          <SecondaryButton
            style={styles.buttonHalf}
            title="Edit goals"
            onPress={handleEditGoals}
            disabled={profileLoading}
          />
          <SecondaryButton
            style={styles.buttonHalf}
            title="Open settings"
            onPress={handleOpenSettings}
          />
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <SecondaryButton
            title={loading ? 'Signing out…' : 'Sign out'}
            onPress={() => signOut()}
            disabled={loading}
          />
        </View>
      </ScrollView>
    </View>
  );
}

