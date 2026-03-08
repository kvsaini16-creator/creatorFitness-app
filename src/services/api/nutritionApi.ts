/**
 * Nutritionix API integration. Provider-specific mapping only.
 * Uses natural/nutrients endpoint: one query returns a list of foods with full nutrition.
 * All responses are normalized to SearchFoodResult; no provider types leak to callers.
 */

import { getNutritionApiConfig } from './nutritionConfig';
import type { SearchFoodResult } from '../../types';
import { success, failure } from '../../types';

const NUTRITIONIX_BASE = 'https://trackapi.nutritionix.com/v2';

/** Nutritionix natural/nutrients response food item (partial). */
interface NutritionixFood {
  food_name?: string;
  brand_name?: string | null;
  serving_qty?: number;
  serving_unit?: string;
  nf_calories?: number;
  nf_protein?: number;
  nf_total_carbohydrate?: number;
  nf_total_fat?: number;
  nix_item_id?: string;
  tag_id?: string;
  [key: string]: unknown;
}

function clampNum(n: unknown): number {
  if (typeof n === 'number' && Number.isFinite(n) && n >= 0) return n;
  if (typeof n === 'number' && Number.isFinite(n) && n < 0) return 0;
  return 0;
}

function normalizeFood(food: NutritionixFood, index: number): SearchFoodResult {
  const name = typeof food.food_name === 'string' && food.food_name.trim()
    ? food.food_name.trim()
    : 'Unknown food';
  const id = food.nix_item_id ?? food.tag_id ?? `nix-${index}`;
  const servingQty = typeof food.serving_qty === 'number' && Number.isFinite(food.serving_qty)
    ? food.serving_qty
    : 1;
  const servingUnit = typeof food.serving_unit === 'string' ? food.serving_unit : '';
  const servingLabel = [servingQty, servingUnit].filter(Boolean).join(' ') || undefined;
  return {
    id: String(id),
    name,
    brand: typeof food.brand_name === 'string' && food.brand_name.trim()
      ? food.brand_name.trim()
      : undefined,
    servingLabel: servingLabel || undefined,
    calories: Math.round(clampNum(food.nf_calories)),
    protein: Math.round(clampNum(food.nf_protein) * 10) / 10,
    carbs: Math.round(clampNum(food.nf_total_carbohydrate) * 10) / 10,
    fats: Math.round(clampNum(food.nf_total_fat) * 10) / 10,
    quantityDefault: servingQty,
    sourceProvider: 'nutritionix',
    rawReference: food as Record<string, unknown>,
  };
}

type Result<T> = { success: true; data: T } | { success: false; error: string };

export const nutritionApi = {
  /**
   * Search foods via natural language. Returns normalized list.
   * Requires credentials in env; returns failure if missing or API error.
   */
  search: async (query: string): Promise<Result<SearchFoodResult[]>> => {
    const config = getNutritionApiConfig();
    if (!config) {
      return failure('Nutrition API is not configured. Add EXPO_PUBLIC_NUTRITIONIX_APP_ID and EXPO_PUBLIC_NUTRITIONIX_APP_KEY to use search.');
    }

    const trimmed = query.trim();
    if (!trimmed) {
      return failure('Enter a food name to search.');
    }

    try {
      const url = `${NUTRITIONIX_BASE}/natural/nutrients`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-app-id': config.appId,
          'x-app-key': config.appKey,
        },
        body: JSON.stringify({ query: trimmed }),
      });

      if (!res.ok) {
        const text = await res.text();
        let message = `Search failed (${res.status})`;
        try {
          const json = JSON.parse(text) as { message?: string };
          if (json.message) message = json.message;
        } catch {
          if (text) message = text.slice(0, 200);
        }
        return failure(message);
      }

      const data = (await res.json()) as { foods?: NutritionixFood[] };
      const foods = Array.isArray(data.foods) ? data.foods : [];
      const normalized = foods.map((f, i) => normalizeFood(f, i));
      return success(normalized);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Search failed. Check your connection.';
      return failure(message);
    }
  },
};
