import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing } from '../theme/theme';
import StatCard from '../components/StatCard';
import MacroBar from '../components/MacroBar';
import Card from '../components/Card';
import FloatingActionButton from '../components/FloatingActionButton';
import MealRow from '../components/MealRow';
import WorkoutRow from '../components/WorkoutRow';
import EmptyState from '../components/EmptyState';
import ErrorView from '../components/ErrorView';
import LoadingSpinner from '../components/LoadingSpinner';
import PrimaryButton from '../components/PrimaryButton';
import { useAuth } from '../context/AuthContext';
import { useDashboardData } from '../hooks/useDashboardData';

type NavProp = CompositeNavigationProp<
  StackNavigationProp<{ MainTabs: undefined; AICoach: undefined }, 'MainTabs'>,
  StackNavigationProp<{ MainTabs: undefined; AICoach: undefined }, 'AICoach'>
>;

const HomeDashboard: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { user, profile } = useAuth();
  const { data, isLoading, error, refetch } = useDashboardData(
    user?.id ?? null,
    profile?.displayName
  );

  const macroTotal =
    data.macroConsumed.protein + data.macroConsumed.carbs + data.macroConsumed.fats;
  const macroTargetTotal =
    data.macroTargets.protein + data.macroTargets.carbs + data.macroTargets.fats;

  if (!user) return null;

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.greeting}>Hi, {data.greetingName} 👋</Text>

        {error ? (
          <ErrorView message={error} onRetry={refetch} />
        ) : null}

        <View style={styles.statsRow}>
          <StatCard label="Goal" value={data.targetCalories} unit="kcal" />
          <StatCard label="Consumed" value={data.consumedCalories} unit="kcal" />
          <StatCard label="Remaining" value={data.remainingCalories} unit="kcal" />
        </View>

        {!data.hasGoal ? (
          <Card>
            <EmptyState
              message="Set your goals to see personalized targets."
              subMessage="Complete goal setup from the app to get started."
            />
          </Card>
        ) : null}

        <Card>
          <Text style={styles.sectionTitle}>Macros</Text>
          {macroTargetTotal > 0 ? (
            <>
              <MacroBar
                protein={data.macroConsumed.protein}
                carbs={data.macroConsumed.carbs}
                fats={data.macroConsumed.fats}
                total={macroTotal || 1}
              />
              <Text style={styles.macroText}>
                Protein: {data.macroConsumed.protein}g / {data.macroTargets.protein}g · Carbs:{' '}
                {data.macroConsumed.carbs}g / {data.macroTargets.carbs}g · Fats:{' '}
                {data.macroConsumed.fats}g / {data.macroTargets.fats}g
              </Text>
            </>
          ) : (
            <EmptyState message="No macro targets set. Complete goal setup." />
          )}
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Recent Meals</Text>
          {data.recentMeals.length === 0 ? (
            <EmptyState message="No meals today yet." subMessage="Add a meal to track calories." />
          ) : (
            data.recentMeals.slice(0, 5).map((meal, idx) => (
              <MealRow
                key={`${meal.name}-${idx}`}
                name={meal.name}
                calories={meal.calories}
                protein={meal.protein}
                carbs={meal.carbs}
                fats={meal.fats}
              />
            ))
          )}
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Recent Workouts</Text>
          {data.recentWorkouts.length === 0 ? (
            <EmptyState message="No workouts yet." subMessage="Log a workout to see it here." />
          ) : (
            data.recentWorkouts.map((w) => (
              <WorkoutRow
                key={w.id}
                name={w.name}
                date={w.date}
                exercises={w.exercises}
              />
            ))
          )}
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Consistency</Text>
          <Text style={styles.streak}>
            {data.consistencyDays} of last {7} days with activity
          </Text>
          {data.consistencyDays === 0 ? (
            <Text style={styles.consistencyHint}>Log meals or workouts to build your streak.</Text>
          ) : null}
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Quick actions</Text>
          <PrimaryButton
            title="Ask AI Coach"
            onPress={() => navigation.navigate('AICoach')}
          />
          <TouchableOpacity style={styles.quickAction}>
            <Text style={styles.quickActionText}>Add meal (coming soon)</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickAction}>
            <Text style={styles.quickActionText}>Log workout (coming soon)</Text>
          </TouchableOpacity>
        </Card>
      </ScrollView>
      <FloatingActionButton
        icon="chatbubbles"
        onPress={() => navigation.navigate('AICoach')}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: 120,
  },
  greeting: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  macroText: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  streak: {
    ...typography.h2,
    color: colors.accent,
    marginTop: spacing.sm,
  },
  consistencyHint: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  quickAction: {
    paddingVertical: spacing.sm,
  },
  quickActionText: {
    ...typography.body,
    color: colors.textSecondary,
  },
});

export default HomeDashboard;
