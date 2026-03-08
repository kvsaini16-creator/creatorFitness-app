/**
 * Nutrition API config from environment.
 * For Nutritionix: EXPO_PUBLIC_NUTRITIONIX_APP_ID, EXPO_PUBLIC_NUTRITIONIX_APP_KEY.
 * If missing, search will return a friendly error (manual entry still works).
 */
const ENV = typeof process !== 'undefined' ? process.env : ({} as NodeJS.Process['env']);

export function getNutritionApiConfig(): {
  appId: string;
  appKey: string;
} | null {
  const appId = ENV.EXPO_PUBLIC_NUTRITIONIX_APP_ID;
  const appKey = ENV.EXPO_PUBLIC_NUTRITIONIX_APP_KEY;
  if (!appId || !appKey) return null;
  return { appId, appKey };
}

export function isNutritionApiConfigured(): boolean {
  return getNutritionApiConfig() !== null;
}
