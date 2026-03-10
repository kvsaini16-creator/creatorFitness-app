/**
 * Progress screen: real-data analytics for last 7 days.
 * Summary cards, calorie trend, weight trend, workout consistency, macro averages.
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useProgressData } from '../hooks/useProgressData';
import { formatShortDate } from '../utils/progressTransforms';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorView from '../components/ErrorView';
import EmptyState from '../components/EmptyState';
import { colors, spacing, typography } from '../theme/theme';

const MAX_BAR_HEIGHT = 100;

export default function ProgressScreen() {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const {
    summary,
    calorieSeries,
    weightSeries,
    macroAverages,
    workoutConsistency,
    isLoading,
    error,
    refetch,
    hasCaloriesData,
    hasWeightData,
  } = useProgressData(uid);

  if (!uid) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Progress</Text>
        <EmptyState message="Sign in to view your progress." />
      </ScrollView>
    );
  }

  if (isLoading && calorieSeries.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Progress</Text>
        <LoadingSpinner />
      </View>
    );
  }

  if (error && calorieSeries.length === 0 && weightSeries.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Progress</Text>
        <ErrorView message={error} onRetry={refetch} />
      </View>
    );
  }

  const maxCal = Math.max(1, ...calorieSeries.map((d) => d.calories));

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={refetch} tintColor={colors.accent} />
      }
    >
      <Text style={styles.title}>Progress</Text>
      <Text style={styles.subtitle}>Last 7 days</Text>
      {error ? (
        <Text style={styles.errorBanner} onPress={refetch}>
          Couldn&apos;t refresh. Tap to retry.
        </Text>
      ) : null}

      <View style={styles.summaryRow}>
        <StatCard label="Avg calories" value={summary.avgCalories} unit="kcal" style={styles.statCard} />
        <StatCard label="Avg protein" value={summary.avgProtein} unit="g" style={styles.statCard} />
      </View>
      <View style={styles.summaryRow}>
        <StatCard label="Workouts" value={summary.workoutsCompleted} unit={`/ ${7} days`} style={styles.statCard} />
        <StatCard
          label="Latest weight"
          value={summary.latestWeightKg != null ? summary.latestWeightKg : '—'}
          unit={summary.latestWeightKg != null ? 'kg' : undefined}
          style={styles.statCard}
        />
      </View>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Weekly calorie trend</Text>
        {hasCaloriesData ? (
          <View style={styles.barChart}>
            {calorieSeries.map((d) => (
              <View key={d.dateKey} style={styles.barColumn}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: Math.max(4, (d.calories / maxCal) * MAX_BAR_HEIGHT),
                    },
                  ]}
                />
                <Text style={styles.barLabel} numberOfLines={1}>
                  {formatShortDate(d.dateKey)}
                </Text>
                <Text style={styles.barValue}>{d.calories}</Text>
              </View>
            ))}
          </View>
        ) : (
          <EmptyState message="No calorie data yet. Log meals to see your trend." />
        )}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Weight trend</Text>
        {hasWeightData ? (
          <View style={styles.weightList}>
            {weightSeries.map((d) => (
              <View key={d.dateKey} style={styles.weightRow}>
                <Text style={styles.weightDate}>{formatShortDate(d.dateKey)}</Text>
                <Text style={styles.weightValue}>{d.weightKg} kg</Text>
              </View>
            ))}
          </View>
        ) : (
          <EmptyState message="No weight entries yet. Add weight in progress entries to see trend." />
        )}
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Workout consistency</Text>
        <Text style={styles.consistencyText}>
          <Text style={styles.consistencyHighlight}>{workoutConsistency}</Text>
          {' of 7 days with a workout'}
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Macro averages</Text>
        <View style={styles.macroRow}>
          <Text style={styles.macroItem}>P: {macroAverages.protein}g</Text>
          <Text style={styles.macroItem}>C: {macroAverages.carbs}g</Text>
          <Text style={styles.macroItem}>F: {macroAverages.fats}g</Text>
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: 120 },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.sm },
  statCard: { flex: 1, minWidth: '45%', margin: 4 },
  section: { marginBottom: spacing.md },
  sectionTitle: { ...typography.h3, color: colors.accent, marginBottom: spacing.sm },
  barChart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: MAX_BAR_HEIGHT + 48 },
  barColumn: { flex: 1, alignItems: 'center', marginHorizontal: 2 },
  bar: { width: '80%', backgroundColor: colors.accent, borderRadius: 4, minHeight: 4 },
  barLabel: { ...typography.body, fontSize: 10, color: colors.textSecondary, marginTop: 4, maxWidth: 36 },
  barValue: { ...typography.body, fontSize: 11, color: colors.textPrimary },
  weightList: { gap: spacing.xs },
  weightRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  weightDate: { ...typography.body, color: colors.textSecondary },
  weightValue: { ...typography.body, color: colors.accent },
  consistencyText: { ...typography.body, color: colors.textPrimary },
  consistencyHighlight: { ...typography.h3, color: colors.accent },
  macroRow: { flexDirection: 'row', gap: spacing.lg },
  macroItem: { ...typography.body, color: colors.textPrimary },
  errorBanner: { ...typography.body, color: colors.error, marginBottom: spacing.sm },
});
