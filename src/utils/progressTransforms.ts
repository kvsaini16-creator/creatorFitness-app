/**
 * Chart-ready and summary transforms for progress analytics.
 * Pure functions; no repository or async.
 */

export interface DayCalorie {
  dateKey: string;
  calories: number;
}

export interface DayWeight {
  dateKey: string;
  weightKg: number;
}

export interface MacroAverages {
  protein: number;
  carbs: number;
  fats: number;
}

export interface ProgressSummary {
  avgCalories: number;
  avgProtein: number;
  workoutsCompleted: number;
  latestWeightKg: number | null;
}

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Format dateKey for chart label e.g. "Mon 9". */
export function formatShortDate(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return dateKey;
  const [y, m, d] = parts;
  const date = new Date(y, m - 1, d);
  if (Number.isNaN(date.getTime())) return dateKey;
  const dayName = SHORT_DAYS[date.getDay()];
  return `${dayName} ${date.getDate()}`;
}

/** Fill last 7 dateKeys with calories (0 for missing). */
export function buildCalorieSeries(
  dateKeys: string[],
  dailyCaloriesMap: Record<string, number>
): DayCalorie[] {
  return dateKeys.map((dateKey) => ({
    dateKey,
    calories: dailyCaloriesMap[dateKey] ?? 0,
  }));
}

/** Extract weight series from progress entries that have weightKg. */
export function buildWeightSeries(
  entries: Array<{ dateKey: string; weightKg?: number }>
): DayWeight[] {
  return entries
    .filter((e) => e.weightKg != null && Number.isFinite(e.weightKg))
    .map((e) => ({ dateKey: e.dateKey, weightKg: e.weightKg! }))
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

/** Average macros over days with data; denominator is at least 1. */
export function buildMacroAverages(
  dailyMacros: Array<{ dateKey: string; protein: number; carbs: number; fats: number }>
): MacroAverages {
  if (dailyMacros.length === 0) {
    return { protein: 0, carbs: 0, fats: 0 };
  }
  const sum = dailyMacros.reduce(
    (acc, d) => ({
      protein: acc.protein + d.protein,
      carbs: acc.carbs + d.carbs,
      fats: acc.fats + d.fats,
    }),
    { protein: 0, carbs: 0, fats: 0 }
  );
  const n = dailyMacros.length;
  return {
    protein: Math.round((sum.protein / n) * 10) / 10,
    carbs: Math.round((sum.carbs / n) * 10) / 10,
    fats: Math.round((sum.fats / n) * 10) / 10,
  };
}

/** Build summary stats for cards. */
export function buildSummary(
  calorieSeries: DayCalorie[],
  weightSeries: DayWeight[],
  macroAverages: MacroAverages,
  workoutCount: number
): ProgressSummary {
  const totalCal = calorieSeries.reduce((s, d) => s + d.calories, 0);
  const daysWithCal = calorieSeries.filter((d) => d.calories > 0).length;
  const avgCalories = daysWithCal > 0 ? Math.round(totalCal / daysWithCal) : 0;
  const latestWeight =
    weightSeries.length > 0 ? weightSeries[weightSeries.length - 1].weightKg : null;
  return {
    avgCalories,
    avgProtein: macroAverages.protein,
    workoutsCompleted: workoutCount,
    latestWeightKg: latestWeight,
  };
}
