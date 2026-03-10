/**
 * Progress analytics for last 7 days. Aggregates from progress_entries, meals, workouts.
 * Keeps repository logic out of the screen.
 */

import { useState, useCallback, useEffect } from 'react';
import { progressRepository } from '../services/repositories/progressRepository';
import { mealsRepository } from '../services/repositories/mealsRepository';
import { workoutsRepository } from '../services/repositories/workoutsRepository';
import { getLast7DateKeys, last7DaysRange, toDateKey } from '../utils/dateUtils';
import {
  buildCalorieSeries,
  buildWeightSeries,
  buildMacroAverages,
  buildSummary,
  type DayCalorie,
  type DayWeight,
  type MacroAverages,
  type ProgressSummary,
} from '../utils/progressTransforms';

export function useProgressData(uid: string | null): {
  summary: ProgressSummary;
  calorieSeries: DayCalorie[];
  weightSeries: DayWeight[];
  macroAverages: MacroAverages;
  workoutConsistency: number;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  hasCaloriesData: boolean;
  hasWeightData: boolean;
} {
  const defaultSummary: ProgressSummary = {
    avgCalories: 0,
    avgProtein: 0,
    workoutsCompleted: 0,
    latestWeightKg: null,
  };

  const [summary, setSummary] = useState<ProgressSummary>(defaultSummary);
  const [calorieSeries, setCalorieSeries] = useState<DayCalorie[]>([]);
  const [weightSeries, setWeightSeries] = useState<DayWeight[]>([]);
  const [macroAverages, setMacroAverages] = useState<MacroAverages>({ protein: 0, carbs: 0, fats: 0 });
  const [workoutConsistency, setWorkoutConsistency] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!uid) {
      setSummary(defaultSummary);
      setCalorieSeries([]);
      setWeightSeries([]);
      setMacroAverages({ protein: 0, carbs: 0, fats: 0 });
      setWorkoutConsistency(0);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const dateKeys = getLast7DateKeys();
    const range = last7DaysRange();

    try {
      const [progressRes, workoutsRes, ...mealsResults] = await Promise.all([
        progressRepository.getProgressEntries(uid, range),
        workoutsRepository.getRecentWorkouts(uid, 14),
        ...dateKeys.map((dateKey) => mealsRepository.getMealsByDate(uid, dateKey)),
      ]);

      const progressEntries = progressRes.success ? progressRes.data : [];
      const workouts = workoutsRes.success ? workoutsRes.data : [];

      const dailyCaloriesMap: Record<string, number> = {};
      const dailyMacrosMap: Array<{ dateKey: string; protein: number; carbs: number; fats: number }> = [];

      dateKeys.forEach((dateKey, i) => {
        const res = mealsResults[i];
        const meals = res?.success ? res.data : [];
        const calories = meals.reduce((s, m) => s + (m.totalCalories ?? 0), 0);
        const protein = meals.reduce((s, m) => s + (m.totalProtein ?? 0), 0);
        const carbs = meals.reduce((s, m) => s + (m.totalCarbs ?? 0), 0);
        const fats = meals.reduce((s, m) => s + (m.totalFats ?? 0), 0);
        dailyCaloriesMap[dateKey] = calories;
        dailyMacrosMap.push({ dateKey, protein, carbs, fats });
      });

      const workoutDateKeys = new Set<string>();
      workouts.forEach((w) => {
        const d = new Date(w.performedAt);
        const key = toDateKey(d);
        if (dateKeys.includes(key)) workoutDateKeys.add(key);
      });

      const calorieSeriesData = buildCalorieSeries(dateKeys, dailyCaloriesMap);
      const weightSeriesData = buildWeightSeries(progressEntries);
      const macroAvgs = buildMacroAverages(dailyMacrosMap);
      const summaryData = buildSummary(
        calorieSeriesData,
        weightSeriesData,
        macroAvgs,
        workoutDateKeys.size
      );

      setCalorieSeries(calorieSeriesData);
      setWeightSeries(weightSeriesData);
      setMacroAverages(macroAvgs);
      setWorkoutConsistency(workoutDateKeys.size);
      setSummary(summaryData);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load progress');
      setSummary(defaultSummary);
      setCalorieSeries([]);
      setWeightSeries([]);
      setMacroAverages({ protein: 0, carbs: 0, fats: 0 });
      setWorkoutConsistency(0);
    } finally {
      setIsLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const hasCaloriesData = calorieSeries.some((d) => d.calories > 0);
  const hasWeightData = weightSeries.length > 0;

  return {
    summary,
    calorieSeries,
    weightSeries,
    macroAverages,
    workoutConsistency,
    isLoading,
    error,
    refetch: fetch,
    hasCaloriesData,
    hasWeightData,
  };
}
