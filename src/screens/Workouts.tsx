/**
 * Workouts screen: recent workouts from Firestore.
 * Refetch on focus; navigate to WorkoutLogger to create.
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useAuth } from '../context/AuthContext';
import { useWorkoutsData } from '../hooks/useWorkoutsData';
import { formatDisplayDate } from '../utils/dateUtils';
import type { RootStackParamList } from '../types/navigation';
import Card from '../components/Card';
import WorkoutRow from '../components/WorkoutRow';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorView from '../components/ErrorView';
import FloatingActionButton from '../components/FloatingActionButton';
import { colors, spacing, typography } from '../theme/theme';

type Nav = StackNavigationProp<RootStackParamList, 'MainTabs'>;

export default function WorkoutsScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const { workouts, isLoading, error, refetch } = useWorkoutsData(uid);

  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch])
  );

  const handleLogWorkout = () => {
    navigation.getParent()?.navigate('WorkoutLogger' as never);
  };

  if (!uid) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Workouts</Text>
        <EmptyState message="Sign in to view and log workouts." />
      </View>
    );
  }

  if (isLoading && workouts.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Workouts</Text>
        <LoadingSpinner />
      </View>
    );
  }

  if (error && workouts.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Workouts</Text>
        <ErrorView message={error} onRetry={refetch} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={refetch} tintColor={colors.accent} />
        }
      >
        <Text style={styles.title}>Workouts</Text>
        {workouts.length === 0 ? (
          <EmptyState
            message="No workouts logged yet."
            subMessage="Tap + to log your first workout."
          />
        ) : (
          workouts.map(({ workout, entries }) => {
            const exerciseNames = [...new Set(entries.map((e) => e.exerciseName))];
            const volumeStr = workout.totalVolume != null ? ` · ${workout.totalVolume} kg volume` : '';
            return (
              <Card key={workout.id} style={styles.workoutCard}>
                <WorkoutRow
                  name={workout.name}
                  date={formatDisplayDate(workout.performedAt)}
                  exercises={exerciseNames.join(', ') || '—'}
                />
                {(entries.length > 0 || volumeStr) && (
                  <Text style={styles.meta}>
                    {entries.length} set{entries.length !== 1 ? 's' : ''}{volumeStr}
                  </Text>
                )}
              </Card>
            );
          })
        )}
      </ScrollView>
      <FloatingActionButton icon="add" onPress={handleLogWorkout} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: 120 },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.md },
  workoutCard: { marginBottom: spacing.md },
  meta: { ...typography.body, color: colors.textSecondary, marginTop: spacing.xs, fontSize: 14 },
});
