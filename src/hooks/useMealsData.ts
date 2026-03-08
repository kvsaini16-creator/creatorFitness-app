/**
 * Meals data for a given date: meals with items and daily totals.
 * Keeps repository logic out of the screen.
 */

import { useState, useCallback, useEffect } from 'react';
import { mealsRepository } from '../services/repositories/mealsRepository';
import type { FirestoreMeal, FirestoreMealItem, MealType } from '../types';

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

export interface MealWithItems {
  meal: FirestoreMeal | null;
  mealType: MealType;
  items: FirestoreMealItem[];
}

export interface DailyTotals {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export function useMealsData(
  uid: string | null,
  dateKey: string
): {
  sections: MealWithItems[];
  dailyTotals: DailyTotals;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  deleteItem: (itemId: string) => Promise<boolean>;
} {
  const [sections, setSections] = useState<MealWithItems[]>(() =>
    MEAL_TYPES.map((mealType) => ({ meal: null, mealType, items: [] }))
  );
  const [dailyTotals, setDailyTotals] = useState<DailyTotals>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!uid) {
      setSections(MEAL_TYPES.map((mealType) => ({ meal: null, mealType, items: [] })));
      setDailyTotals({ calories: 0, protein: 0, carbs: 0, fats: 0 });
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const mealsRes = await mealsRepository.getMealsByDate(uid, dateKey);
      if (!mealsRes.success) {
        setError(mealsRes.error);
        setSections(MEAL_TYPES.map((mealType) => ({ meal: null, mealType, items: [] })));
        setDailyTotals({ calories: 0, protein: 0, carbs: 0, fats: 0 });
        setIsLoading(false);
        return;
      }

      const meals = mealsRes.data;
      const sectionsWithItems: MealWithItems[] = await Promise.all(
        MEAL_TYPES.map(async (mealType) => {
          const meal = meals.find((m) => m.mealType === mealType) ?? null;
          let items: FirestoreMealItem[] = [];
          if (meal) {
            const itemsRes = await mealsRepository.getMealItemsByMeal(meal.id);
            if (itemsRes.success) items = itemsRes.data;
          }
          return { meal, mealType, items };
        })
      );

      const totals = sectionsWithItems.reduce(
        (acc, s) => {
          if (s.meal) {
            acc.calories += s.meal.totalCalories ?? 0;
            acc.protein += s.meal.totalProtein ?? 0;
            acc.carbs += s.meal.totalCarbs ?? 0;
            acc.fats += s.meal.totalFats ?? 0;
          }
          return acc;
        },
        { calories: 0, protein: 0, carbs: 0, fats: 0 }
      );

      setSections(sectionsWithItems);
      setDailyTotals(totals);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load meals');
      setSections(MEAL_TYPES.map((mealType) => ({ meal: null, mealType, items: [] })));
      setDailyTotals({ calories: 0, protein: 0, carbs: 0, fats: 0 });
    } finally {
      setIsLoading(false);
    }
  }, [uid, dateKey]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const deleteItem = useCallback(
    async (itemId: string): Promise<boolean> => {
      if (!uid) return false;
      const res = await mealsRepository.deleteMealItem(itemId);
      if (res.success) {
        await fetch();
        return true;
      }
      return false;
    },
    [uid, fetch]
  );

  return {
    sections,
    dailyTotals,
    isLoading,
    error,
    refetch: fetch,
    deleteItem,
  };
}
