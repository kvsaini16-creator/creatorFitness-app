/**
 * Meals repository. Firestore meals + meal_items collections.
 * Safe when Firebase is not configured.
 */

import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  deleteDoc,
} from 'firebase/firestore';
import { firestore } from '../firebase';
import type {
  FirestoreMeal,
  FirestoreMealItem,
  MealType,
  MealItemSource,
} from '../../types';
import type { SearchFoodResult } from '../../types';
import { success, failure } from '../../types';
import { nowISO } from '../../utils/dateUtils';

const MEALS_COLLECTION = 'meals';
const MEAL_ITEMS_COLLECTION = 'meal_items';

function notConfigured() {
  return failure('Firebase is not configured.');
}

type Result<T> = { success: true; data: T } | { success: false; error: string };

const mealsRepo = {
  getMealsByDate: async (
    uid: string,
    dateKey: string
  ): Promise<Result<FirestoreMeal[]>> => {
    if (!firestore) return notConfigured();
    try {
      const q = query(
        collection(firestore, MEALS_COLLECTION),
        where('uid', '==', uid),
        where('dateKey', '==', dateKey)
      );
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => d.data() as FirestoreMeal);
      return success(list);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load meals';
      return failure(message);
    }
  },

  getMealItemsByMeal: async (
    mealId: string
  ): Promise<Result<FirestoreMealItem[]>> => {
    if (!firestore) return notConfigured();
    try {
      const q = query(
        collection(firestore, MEAL_ITEMS_COLLECTION),
        where('mealId', '==', mealId)
      );
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => d.data() as FirestoreMealItem);
      return success(list);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load meal items';
      return failure(message);
    }
  },

  getMealItem: async (itemId: string): Promise<Result<FirestoreMealItem>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, MEAL_ITEMS_COLLECTION, itemId);
      const snap = await getDoc(ref);
      if (!snap.exists()) return failure('Item not found');
      return success(snap.data() as FirestoreMealItem);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to load meal item';
      return failure(message);
    }
  },

  createMeal: async (
    uid: string,
    dateKey: string,
    mealType: MealType
  ): Promise<Result<FirestoreMeal>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(collection(firestore, MEALS_COLLECTION));
      const now = nowISO();
      const meal: FirestoreMeal = {
        id: ref.id,
        uid,
        dateKey,
        mealType,
        totalCalories: 0,
        totalProtein: 0,
        totalCarbs: 0,
        totalFats: 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, meal);
      return success(meal);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to create meal';
      return failure(message);
    }
  },

  /** Get or create a meal for (uid, dateKey, mealType). */
  ensureMeal: async (
    uid: string,
    dateKey: string,
    mealType: MealType
  ): Promise<Result<FirestoreMeal>> => {
    if (!firestore) return notConfigured();
    try {
      const q = query(
        collection(firestore, MEALS_COLLECTION),
        where('uid', '==', uid),
        where('dateKey', '==', dateKey)
      );
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => d.data() as FirestoreMeal);
      const existing = list.find((m) => m.mealType === mealType);
      if (existing) return success(existing);
      const ref = doc(collection(firestore, MEALS_COLLECTION));
      const now = nowISO();
      const meal: FirestoreMeal = {
        id: ref.id,
        uid,
        dateKey,
        mealType,
        totalCalories: 0,
        totalProtein: 0,
        totalCarbs: 0,
        totalFats: 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, meal);
      return success(meal);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to ensure meal';
      return failure(message);
    }
  },

  addMealItem: async (
    uid: string,
    mealId: string,
    data: {
      dateKey: string;
      mealType: MealType;
      name: string;
      quantity: number;
      calories: number;
      protein: number;
      carbs: number;
      fats: number;
      source?: MealItemSource;
      brand?: string;
      servingLabel?: string;
    }
  ): Promise<Result<FirestoreMealItem>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(collection(firestore, MEAL_ITEMS_COLLECTION));
      const now = nowISO();
      const item: FirestoreMealItem = {
        id: ref.id,
        uid,
        mealId,
        dateKey: data.dateKey,
        mealType: data.mealType,
        name: data.name,
        quantity: data.quantity,
        calories: data.calories,
        protein: data.protein,
        carbs: data.carbs,
        fats: data.fats,
        source: data.source ?? 'manual',
        brand: data.brand,
        servingLabel: data.servingLabel,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, item);
      const totalsRes = await mealsRepo.updateMealTotals(mealId);
      if (!totalsRes.success) return totalsRes;
      return success(item);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to add meal item';
      return failure(message);
    }
  },

  /**
   * Ensure meal, then add one item from a normalized search result (source = api).
   */
  addMealItemFromSearch: async (
    uid: string,
    dateKey: string,
    mealType: MealType,
    food: SearchFoodResult,
    quantity: number,
    paramMealId?: string
  ): Promise<Result<FirestoreMealItem>> => {
    let targetMealId: string;
    if (paramMealId) {
      targetMealId = paramMealId;
    } else {
      const ensureRes = await mealsRepo.ensureMeal(uid, dateKey, mealType);
      if (!ensureRes.success) return ensureRes;
      targetMealId = ensureRes.data.id;
    }
    return mealsRepo.addMealItem(uid, targetMealId, {
      dateKey,
      mealType,
      name: food.name,
      quantity,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fats: food.fats,
      source: 'api',
      brand: food.brand,
      servingLabel: food.servingLabel,
    });
  },

  updateMealItem: async (
    itemId: string,
    updates: Partial<Pick<FirestoreMealItem, 'name' | 'quantity' | 'calories' | 'protein' | 'carbs' | 'fats' | 'brand' | 'servingLabel'>>
  ): Promise<Result<FirestoreMealItem>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, MEAL_ITEMS_COLLECTION, itemId);
      const snap = await getDoc(ref);
      if (!snap.exists()) return failure('Item not found');
      const current = snap.data() as FirestoreMealItem;
      const updated: FirestoreMealItem = {
        ...current,
        ...updates,
        updatedAt: nowISO(),
      };
      await setDoc(ref, updated);
      const totalsRes = await mealsRepo.updateMealTotals(current.mealId);
      if (!totalsRes.success) return totalsRes;
      return success(updated);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to update meal item';
      return failure(message);
    }
  },

  updateMealTotals: async (mealId: string): Promise<Result<void>> => {
    if (!firestore) return notConfigured();
    try {
      const itemsRef = collection(firestore, MEAL_ITEMS_COLLECTION);
      const q = query(itemsRef, where('mealId', '==', mealId));
      const snap = await getDocs(q);
      let totalCalories = 0;
      let totalProtein = 0;
      let totalCarbs = 0;
      let totalFats = 0;
      snap.docs.forEach((d) => {
        const item = d.data() as FirestoreMealItem;
        totalCalories += item.calories * item.quantity;
        totalProtein += item.protein * item.quantity;
        totalCarbs += item.carbs * item.quantity;
        totalFats += item.fats * item.quantity;
      });
      const mealRef = doc(firestore, MEALS_COLLECTION, mealId);
      const mealSnap = await getDoc(mealRef);
      if (!mealSnap.exists()) return failure('Meal not found');
      const current = mealSnap.data() as FirestoreMeal;
      await setDoc(mealRef, {
        ...current,
        totalCalories,
        totalProtein,
        totalCarbs,
        totalFats,
        updatedAt: nowISO(),
      });
      return success(undefined);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to update meal totals';
      return failure(message);
    }
  },

  deleteMealItem: async (itemId: string): Promise<Result<void>> => {
    if (!firestore) return notConfigured();
    try {
      const ref = doc(firestore, MEAL_ITEMS_COLLECTION, itemId);
      const snap = await getDoc(ref);
      if (!snap.exists()) return failure('Item not found');
      const item = snap.data() as FirestoreMealItem;
      const mealId = item.mealId;
      await deleteDoc(ref);
      const totalsRes = await mealsRepo.updateMealTotals(mealId);
      if (!totalsRes.success) return totalsRes;
      return success(undefined);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete meal item';
      return failure(message);
    }
  },
};

export const mealsRepository = mealsRepo;
