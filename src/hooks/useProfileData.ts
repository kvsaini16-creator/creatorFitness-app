import { useCallback, useEffect, useState } from 'react';
import { goalsRepository } from '../services/repositories/goalsRepository';
import { mealsRepository } from '../services/repositories/mealsRepository';
import { workoutsRepository } from '../services/repositories/workoutsRepository';
import { progressRepository } from '../services/repositories/progressRepository';
import { todayDateKey, last7DaysRange, toDateKey } from '../utils/dateUtils';
import type { FirestoreGoal, FirestoreProgressEntry } from '../types';

export interface ProfileStats {
  caloriesToday: number | null;
  workoutsLast7: number;
  latestWeightKg: number | null;
}

export interface ProfileSummary {
  hasGoal: boolean;
  goalTypeLabel: string | null;
  activityLevelLabel: string | null;
  currentWeightKg: number | null;
  targetWeightKg: number | null;
  calorieTarget: number | null;
  macroTargets: {
    protein: number | null;
    carbs: number | null;
    fats: number | null;
  };
  stats: ProfileStats;
}

type GoalResult = { success: true; data: FirestoreGoal | null } | { success: false; error: string };

export function useProfileData(uid: string | null): {
  summary: ProfileSummary;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const defaultSummary: ProfileSummary = {
    hasGoal: false,
    goalTypeLabel: null,
    activityLevelLabel: null,
    currentWeightKg: null,
    targetWeightKg: null,
    calorieTarget: null,
    macroTargets: { protein: null, carbs: null, fats: null },
    stats: {
      caloriesToday: null,
      workoutsLast7: 0,
      latestWeightKg: null,
    },
  };

  const [summary, setSummary] = useState<ProfileSummary>(defaultSummary);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!uid) {
      setSummary(defaultSummary);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const dateKey = todayDateKey();
    const range = last7DaysRange();

    try {
      const [goalRes, mealsRes, workoutsRes, progressRes] = await Promise.all([
        goalsRepository.getByUserId(uid) as Promise<GoalResult>,
        mealsRepository.getMealsByDate(uid, dateKey),
        workoutsRepository.getRecentWorkouts(uid, 20),
        progressRepository.getProgressEntries(uid, range),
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

      // Goal summary
      const hasGoal = !!goal;
      const goalTypeLabel = goal ? goal.goalType.replace(/_/g, ' ') : null;
      const activityLevelLabel = goal ? goal.activityLevel.replace(/_/g, ' ') : null;
      const currentWeightKg = goal ? goal.weightKg : null;
      const targetWeightKg = goal ? goal.targetWeightKg : null;
      const calorieTarget = goal ? goal.targetCalories : null;
      const macroTargets = goal
        ? {
            protein: goal.proteinTarget,
            carbs: goal.carbTarget,
            fats: goal.fatTarget,
          }
        : { protein: null, carbs: null, fats: null };

      // Calories today from meals totals
      const caloriesToday = meals.reduce(
        (sum, m) => sum + (m.totalCalories ?? 0),
        0
      );
      const caloriesTodayValue = caloriesToday > 0 ? caloriesToday : null;

      // Workouts in last 7 days (by performedAt dateKey)
      const fromKey = range.fromDateKey;
      const toKey = range.toDateKey;
      const workoutsLast7 = workouts.filter((w) => {
        const key = toDateKey(new Date(w.performedAt));
        return key >= fromKey && key <= toKey;
      }).length;

      // Latest weight from progress entries
      const latestWeightKg = getLatestWeight(progressEntries);

      setSummary({
        hasGoal,
        goalTypeLabel,
        activityLevelLabel,
        currentWeightKg,
        targetWeightKg,
        calorieTarget,
        macroTargets,
        stats: {
          caloriesToday: caloriesTodayValue,
          workoutsLast7,
          latestWeightKg,
        },
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to load profile data';
      setError(message);
      setSummary(defaultSummary);
    } finally {
      setIsLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    summary,
    isLoading,
    error,
    refetch: load,
  };
}

function getLatestWeight(entries: FirestoreProgressEntry[]): number | null {
  if (!entries.length) return null;
  // entries are already sorted asc by dateKey when using range, but be defensive
  const sorted = [...entries].sort((a, b) => {
    if (a.dateKey === b.dateKey) return 0;
    return a.dateKey < b.dateKey ? -1 : 1;
  });
  for (let i = sorted.length - 1; i >= 0; i--) {
    const w = sorted[i].weightKg;
    if (typeof w === 'number' && !Number.isNaN(w) && w > 0) {
      return w;
    }
  }
  return null;
}

