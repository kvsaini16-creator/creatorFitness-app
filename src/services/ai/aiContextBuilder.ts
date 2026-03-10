/**
 * AI Coach context builder.
 * Gathers concise, relevant user context from repositories for use in prompts.
 * Repository access lives here, not in screens or provider code.
 */

import { goalsRepository } from '../repositories/goalsRepository';
import { mealsRepository } from '../repositories/mealsRepository';
import { workoutsRepository } from '../repositories/workoutsRepository';
import { progressRepository } from '../repositories/progressRepository';
import { todayDateKey, last7DaysRange, formatDisplayDate } from '../../utils/dateUtils';
import type { FirestoreGoal, FirestoreMeal, FirestoreWorkout, FirestoreProgressEntry } from '../../types';

interface GoalSnapshot {
  goalType?: string | null;
  targetCalories?: number | null;
  proteinTarget?: number | null;
  carbTarget?: number | null;
  fatTarget?: number | null;
  activityLevel?: string | null;
}

interface TodayNutritionSnapshot {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

interface WorkoutSummary {
  name: string;
  performedAtLabel: string;
}

interface ProgressSnapshot {
  consistencyDays: number;
  latestWeightKg: number | null;
}

interface AIUserContextSnapshot {
  goal?: GoalSnapshot;
  todayNutrition?: TodayNutritionSnapshot;
  recentWorkouts?: WorkoutSummary[];
  progress?: ProgressSnapshot;
}

function snapshotGoal(goal: FirestoreGoal | null): GoalSnapshot | undefined {
  if (!goal) return undefined;
  return {
    goalType: goal.goalType,
    targetCalories: goal.targetCalories,
    proteinTarget: goal.proteinTarget,
    carbTarget: goal.carbTarget,
    fatTarget: goal.fatTarget,
    activityLevel: goal.activityLevel,
  };
}

function snapshotTodayNutrition(meals: FirestoreMeal[]): TodayNutritionSnapshot | undefined {
  if (!meals.length) return undefined;
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fats = 0;
  meals.forEach((m) => {
    calories += m.totalCalories ?? 0;
    protein += m.totalProtein ?? 0;
    carbs += m.totalCarbs ?? 0;
    fats += m.totalFats ?? 0;
  });
  if (calories <= 0 && protein <= 0 && carbs <= 0 && fats <= 0) {
    return undefined;
  }
  return { calories, protein, carbs, fats };
}

function snapshotRecentWorkouts(workouts: FirestoreWorkout[]): WorkoutSummary[] | undefined {
  if (!workouts.length) return undefined;
  const summaries: WorkoutSummary[] = workouts
    .slice(0, 3)
    .map((w) => ({
      name: w.name || 'Workout',
      performedAtLabel: formatDisplayDate(w.performedAt),
    }));
  return summaries.length ? summaries : undefined;
}

function snapshotProgress(entries: FirestoreProgressEntry[]): ProgressSnapshot | undefined {
  if (!entries.length) return undefined;
  // Consistency: count days with workoutCompleted === true in range
  const consistencyDays = entries.filter((e) => !!e.workoutCompleted).length;

  // Latest weight by dateKey (entries are already sorted ascending in range queries)
  let latestWeightKg: number | null = null;
  for (let i = entries.length - 1; i >= 0; i--) {
    const w = entries[i].weightKg;
    if (typeof w === 'number' && !Number.isNaN(w) && w > 0) {
      latestWeightKg = w;
      break;
    }
  }

  if (!consistencyDays && latestWeightKg == null) return undefined;
  return { consistencyDays, latestWeightKg };
}

function renderContext(snapshot: AIUserContextSnapshot): string | null {
  const lines: string[] = [];

  if (snapshot.goal) {
    const parts: string[] = [];
    if (snapshot.goal.goalType) {
      const readable = String(snapshot.goal.goalType).replace(/_/g, ' ');
      parts.push(readable);
    }
    if (
      typeof snapshot.goal.targetCalories === 'number' &&
      snapshot.goal.targetCalories > 0
    ) {
      parts.push(`${Math.round(snapshot.goal.targetCalories)} kcal/day`);
    }
    lines.push(`Goal: ${parts.join(', ') || 'not set'}`);

    const macros: string[] = [];
    if (typeof snapshot.goal.proteinTarget === 'number' && snapshot.goal.proteinTarget > 0) {
      macros.push(`${Math.round(snapshot.goal.proteinTarget)}g protein`);
    }
    if (typeof snapshot.goal.carbTarget === 'number' && snapshot.goal.carbTarget > 0) {
      macros.push(`${Math.round(snapshot.goal.carbTarget)}g carbs`);
    }
    if (typeof snapshot.goal.fatTarget === 'number' && snapshot.goal.fatTarget > 0) {
      macros.push(`${Math.round(snapshot.goal.fatTarget)}g fats`);
    }
    if (macros.length) {
      lines.push(`Daily macro targets: ${macros.join(', ')}`);
    }
    if (snapshot.goal.activityLevel) {
      lines.push(`Activity level: ${snapshot.goal.activityLevel}`);
    }
  }

  if (snapshot.todayNutrition) {
    lines.push(
      `Today so far: ${Math.round(snapshot.todayNutrition.calories)} kcal, ` +
        `${Math.round(snapshot.todayNutrition.protein)}g protein, ` +
        `${Math.round(snapshot.todayNutrition.carbs)}g carbs, ` +
        `${Math.round(snapshot.todayNutrition.fats)}g fats`
    );
  }

  if (snapshot.recentWorkouts && snapshot.recentWorkouts.length) {
    const parts = snapshot.recentWorkouts.map(
      (w) => `${w.name} (${w.performedAtLabel})`
    );
    lines.push(`Recent workouts: ${parts.join('; ')}`);
  }

  if (snapshot.progress) {
    if (snapshot.progress.consistencyDays > 0) {
      lines.push(
        `Workout consistency: ${snapshot.progress.consistencyDays} active days in the last 7`
      );
    }
    if (
      typeof snapshot.progress.latestWeightKg === 'number' &&
      snapshot.progress.latestWeightKg > 0
    ) {
      lines.push(`Latest weight: ${snapshot.progress.latestWeightKg.toFixed(1)} kg`);
    }
  }

  if (!lines.length) return null;
  return lines.join('\n');
}

/**
 * Build a concise user context block for AI prompts.
 * Returns null if no meaningful context is available or repositories are unavailable.
 */
export async function buildAIUserContext(uid: string): Promise<string | null> {
  try {
    const dateKey = todayDateKey();
    const range = last7DaysRange();

    const [goalRes, mealsRes, workoutsRes, progressRes] = await Promise.all([
      goalsRepository.getByUserId(uid),
      mealsRepository.getMealsByDate(uid, dateKey),
      workoutsRepository.getRecentWorkouts(uid, 7),
      progressRepository.getProgressEntries(uid, range),
    ]);

    const snapshot: AIUserContextSnapshot = {};

    if (goalRes.success && goalRes.data) {
      snapshot.goal = snapshotGoal(goalRes.data as FirestoreGoal);
    }

    if (mealsRes.success && mealsRes.data?.length) {
      snapshot.todayNutrition = snapshotTodayNutrition(
        mealsRes.data as FirestoreMeal[]
      );
    }

    if (workoutsRes.success && workoutsRes.data?.length) {
      snapshot.recentWorkouts = snapshotRecentWorkouts(
        workoutsRes.data as FirestoreWorkout[]
      );
    }

    if (progressRes.success && progressRes.data?.length) {
      snapshot.progress = snapshotProgress(
        progressRes.data as FirestoreProgressEntry[]
      );
    }

    return renderContext(snapshot);
  } catch {
    // If anything unexpected happens, fail soft and let the AI answer generically.
    return null;
  }
}

