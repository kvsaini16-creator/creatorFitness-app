/**
 * Meals screen: today’s meal sections with Firestore-backed data.
 * Add / edit / delete food items; daily and per-meal totals.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useAuth } from '../context/AuthContext';
import { todayDateKey } from '../utils/dateUtils';
import { useMealsData } from '../hooks/useMealsData';
import type { RootStackParamList } from '../types/navigation';
import type { FirestoreMealItem } from '../types';
import Card from '../components/Card';
import EmptyState from '../components/EmptyState';
import MealRow from '../components/MealRow';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorView from '../components/ErrorView';
import PrimaryButton from '../components/PrimaryButton';
import { colors, spacing, typography } from '../theme/theme';

type Nav = StackNavigationProp<RootStackParamList, 'AddFood'>;

const MEAL_LABELS: Record<string, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snacks: 'Snacks',
};

function itemTotals(item: FirestoreMealItem) {
  const q = item.quantity;
  return {
    calories: Math.round(item.calories * q),
    protein: Math.round(item.protein * q),
    carbs: Math.round(item.carbs * q),
    fats: Math.round(item.fats * q),
  };
}

export default function MealsScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const dateKey = todayDateKey();

  const {
    sections,
    dailyTotals,
    isLoading,
    error,
    refetch,
    deleteItem,
  } = useMealsData(uid, dateKey);

  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch])
  );

  const handleAddFood = (mealType: 'breakfast' | 'lunch' | 'dinner' | 'snacks', mealId?: string) => {
    navigation.getParent()?.navigate('AddFood' as never, {
      initialMealType: mealType,
      mealId,
      mode: 'create',
    } as never);
  };

  const handleEditFood = (mealItemId: string) => {
    navigation.getParent()?.navigate('AddFood' as never, {
      mealItemId,
      mode: 'edit',
    } as never);
  };

  const handleDeleteFood = (itemId: string, itemName: string) => {
    Alert.alert(
      'Remove food',
      `Remove "${itemName}" from this meal?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => deleteItem(itemId),
        },
      ]
    );
  };

  if (isLoading && sections.every((s) => s.items.length === 0 && !s.meal)) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Meals</Text>
        <LoadingSpinner />
      </View>
    );
  }

  if (error && sections.every((s) => s.items.length === 0)) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Meals</Text>
        <ErrorView message={error} onRetry={refetch} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={false}
          onRefresh={refetch}
          tintColor={colors.accent}
        />
      }
    >
      <Text style={styles.title}>Meals</Text>
      <Text style={styles.subtitle}>{dateKey}</Text>

      <Card style={styles.dailyCard}>
        <Text style={styles.dailyLabel}>Daily totals</Text>
        <Text style={styles.dailyCals}>{dailyTotals.calories} kcal</Text>
        <Text style={styles.dailyMacros}>
          P: {dailyTotals.protein}g · C: {dailyTotals.carbs}g · F: {dailyTotals.fats}g
        </Text>
      </Card>

      {sections.map((section) => {
        const label = MEAL_LABELS[section.mealType] ?? section.mealType;
        const mealCals = section.meal?.totalCalories ?? 0;
        const mealProtein = section.meal?.totalProtein ?? 0;
        const mealCarbs = section.meal?.totalCarbs ?? 0;
        const mealFats = section.meal?.totalFats ?? 0;
        const hasItems = section.items.length > 0;

        return (
          <Card key={section.mealType} style={styles.mealCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.mealType}>{label}</Text>
              {hasItems && (
                <Text style={styles.sectionTotals}>
                  {mealCals} kcal · P: {mealProtein}g C: {mealCarbs}g F: {mealFats}g
                </Text>
              )}
            </View>
            {!hasItems ? (
              <EmptyState message="No foods added." />
            ) : (
              section.items.map((item) => {
                const t = itemTotals(item);
                return (
                  <MealRow
                    key={item.id}
                    name={item.name}
                    calories={t.calories}
                    protein={t.protein}
                    carbs={t.carbs}
                    fats={t.fats}
                    onEdit={() => handleEditFood(item.id)}
                    onDelete={() => handleDeleteFood(item.id, item.name)}
                  />
                );
              })
            )}
            <PrimaryButton
              title="Add food"
              onPress={() => handleAddFood(section.mealType, section.meal?.id ?? undefined)}
              style={styles.addBtn}
            />
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 120,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  dailyCard: {
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  dailyLabel: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  dailyCals: {
    ...typography.h2,
    color: colors.accent,
  },
  dailyMacros: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  mealCard: {
    marginBottom: spacing.md,
  },
  sectionHeader: {
    marginBottom: spacing.sm,
  },
  mealType: {
    ...typography.h3,
    color: colors.accent,
  },
  sectionTotals: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  addBtn: {
    marginTop: spacing.sm,
  },
});
