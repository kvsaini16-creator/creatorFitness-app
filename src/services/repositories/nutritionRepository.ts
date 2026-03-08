/**
 * Nutrition search repository. App-facing layer for food search.
 * Delegates to the configured nutrition API (Nutritionix); keeps API details out of screens.
 */

import { nutritionApi } from '../api/nutritionApi';
import { getNutritionApiConfig } from '../api/nutritionConfig';
import type { SearchFoodResult } from '../../types';
import { success, failure } from '../../types';

type Result<T> = { success: true; data: T } | { success: false; error: string };

export const nutritionRepository = {
  isConfigured: (): boolean => getNutritionApiConfig() !== null,

  /**
   * Search foods by query. Returns normalized results.
   * If API is not configured, returns a friendly error (no throw).
   */
  search: async (query: string): Promise<Result<SearchFoodResult[]>> => {
    if (!getNutritionApiConfig()) {
      return failure(
        'Food search is not configured. Add Nutritionix keys in .env or add the food manually.'
      );
    }
    return nutritionApi.search(query);
  },
};
