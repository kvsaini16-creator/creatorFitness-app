/**
 * Dashboard aggregation: fetches goal, today's meals, recent workouts, progress,
 * and returns a typed view model. Keeps Firebase/repository logic out of the screen.
 */

import { useState, useCallback, useEffect } from 'react';
import { goalsRepository } from '../services/repositories/goalsRepository';
import { mealsRepository } from '../services/repositories/mealsRepository';
import { workoutsRepository } from '../services/repositories/workoutsRepository';
import { progressRepository } from '../services/repositories/progressRepository';
import { todayDateKey, formatDisplayDate } from '../utils/dateUtils';

export interface DashboardMacros {
  protein: number;
  carbs: number;
  fats: number;
}

export interface DashboardMealRow {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface DashboardWorkoutRow {
  id: string;
  name: string;
  date: string;
  exercises: string;
}

export interface DashboardData {
  greetingName: string;
  targetCalories: number;
  consumedCalories: number;
  remainingCalories: number;
  macroTargets: DashboardMacros;
  macroConsumed: DashboardMacros;
  recentMeals: DashboardMealRow[];
  recentWorkouts: DashboardWorkoutRow[];
  consistencyDays: number;
  hasGoal: boolean;
  hasMealsToday: boolean;
  hasWorkouts: boolean;
}

const DEFAULT_MACROS: DashboardMacros = { protein: 0, carbs: 0, fats: 0 };
const FALLBACK_TARGET_CALORIES = 2000;
const RECENT_WORKOUTS_LIMIT = 5;
const RECENT_WORKOUTS_DISPLAY = 3;
const CONSISTENCY_DAYS_LOOKBACK = 7;

function last7DaysDateKeyRange(): { fromDateKey: string; toDateKey: string } {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - (CONSISTENCY_DAYS_LOOKBACK - 1));
  const y = from.getFullYear();
  const m = String(from.getMonth() + 1).padStart(2, '0');
  const d = String(from.getDate()).padStart(2, '0');
  return { fromDateKey: `${y}-${m}-${d}`, toDateKey: todayDateKey() };
}

function emptyDashboardData(greetingName: string): DashboardData {
  return {
    greetingName,
    targetCalories: FALLBACK_TARGET_CALORIES,
    consumedCalories: 0,
    remainingCalories: FALLBACK_TARGET_CALORIES,
    macroTargets: { protein: 150, carbs: 200, fats: 65 },
    macroConsumed: DEFAULT_MACROS,
    recentMeals: [],
    recentWorkouts: [],
    consistencyDays: 0,
    hasGoal: false,
    hasMealsToday: false,
    hasWorkouts: false,
  };
}

export function useDashboardData(
  uid: string | null,
  displayName?: string | null
): {
  data: DashboardData;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [data, setData] = useState<DashboardData>(() =>
    emptyDashboardData(displayName?.trim() || 'Welcome back')
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!uid) {
      setData(emptyDashboardData(displayName?.trim() || 'Welcome back'));
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const dateKey = todayDateKey();
    const greetingName = displayName?.trim() || 'Welcome back';

    try {
      const [goalRes, mealsRes, workoutsRes, progressRes] = await Promise.all([
        goalsRepository.getByUserId(uid),
        mealsRepository.getMealsByDate(uid, dateKey),
        workoutsRepository.getRecentWorkouts(uid, RECENT_WORKOUTS_LIMIT),
        progressRepository.getProgressEntries(uid, last7DaysDateKeyRange()),
      ]);

      const firstError =
        (!goalRes.success && goalRes.error) ||
        (!mealsRes.success && mealsRes.error) ||
        (!workoutsRes.success && workoutsRes.error) ||
        (!progressRes.success && progressRes.error) ||
        null;
      if (firstError) setError(firstError);

      const goal = goalRes.success ? goalRes.data : null;
      const meals = mealsRes.success ? mealsRes.data : [];
      const workouts = workoutsRes.success ? workoutsRes.data : [];
      const progressEntries = progressRes.success ? progressRes.data : [];

      const targetCalories = goal?.targetCalories ?? FALLBACK_TARGET_CALORIES;
      const macroTargets: DashboardMacros = goal
        ? { protein: goal.proteinTarget, carbs: goal.carbTarget, fats: goal.fatTarget }
        : { protein: 150, carbs: 200, fats: 65 };

      const consumedCalories = meals.reduce((s, m) => s + (m.totalCalories ?? 0), 0);
      const macroConsumed: DashboardMacros = meals.reduce(
        (acc, m) => ({
          protein: acc.protein + (m.totalProtein ?? 0),
          carbs: acc.carbs + (m.totalCarbs ?? 0),
          fats: acc.fats + (m.totalFats ?? 0),
        }),
        DEFAULT_MACROS
      );

      const remainingCalories = Math.max(0, targetCalories - consumedCalories);

      const recentMeals: DashboardMealRow[] = meals.map((m) => ({
        name: m.mealType,
        calories: m.totalCalories ?? 0,
        protein: m.totalProtein ?? 0,
        carbs: m.totalCarbs ?? 0,
        fats: m.totalFats ?? 0,
      }));

      const workoutsToShow = workouts.slice(0, RECENT_WORKOUTS_DISPLAY);
      const entriesResults = await Promise.all(
        workoutsToShow.map((w) => workoutsRepository.getWorkoutEntries(w.id))
      );

      const recentWorkouts: DashboardWorkoutRow[] = workoutsToShow.map((w, i) => {
        const entries = entriesResults[i].success ? entriesResults[i].data : [];
        const exerciseNames = [...new Set(entries.map((e) => e.exerciseName))];
        return {
          id: w.id,
          name: w.name,
          date: formatDisplayDate(w.performedAt),
          exercises: exerciseNames.join(', ') || '—',
        };
      });

      const consistencyDays = progressEntries.filter(
        (p) => p.workoutCompleted === true || (p.caloriesConsumed ?? 0) > 0
      ).length;

      setData({
        greetingName,
        targetCalories,
        consumedCalories,
        remainingCalories,
        macroTargets,
        macroConsumed,
        recentMeals,
        recentWorkouts,
        consistencyDays,
        hasGoal: goal != null,
        hasMealsToday: meals.length > 0,
        hasWorkouts: workouts.length > 0,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard');
      setData(emptyDashboardData(greetingName));
    } finally {
      setIsLoading(false);
    }
  }, [uid, displayName]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, isLoading, error, refetch: fetch };
}
