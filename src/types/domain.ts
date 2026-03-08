/**
 * Domain types for the fitness app.
 * Centralized for consistency across services, repositories, and UI.
 */

export interface UserProfile {
  id: string;
  name: string;
  calorieGoal: number;
  streak: number;
  email?: string;
}

/** Firestore user profile document (MVP). Used for auth/profile only. */
export interface FirestoreProfile {
  uid: string;
  email: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
  onboardingCompleted: boolean;
  premium: boolean;
}

export interface Goal {
  id: string;
  userId: string;
  type: 'calorie' | 'weight' | 'workout' | 'macro';
  target: number | Record<string, number>;
  current?: number | Record<string, number>;
  deadline?: string;
  createdAt?: string;
}

/** Goal type for the setup flow (fat loss, muscle gain, etc.). */
export type GoalType = 'fat_loss' | 'muscle_gain' | 'maintenance' | 'strength';

/** Activity level for TDEE calculation. */
export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active'
  | 'athlete';

/** Gender for BMR calculation. */
export type Gender = 'male' | 'female' | 'other';

/** Firestore goal document (one per user, keyed by uid). */
export interface FirestoreGoal {
  uid: string;
  goalType: GoalType;
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  targetCalories: number;
  proteinTarget: number;
  carbTarget: number;
  fatTarget: number;
  createdAt: string;
  updatedAt: string;
}

export interface MealItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface Meal {
  id: string;
  type: string;
  foods: MealItem[];
  totalCalories: number;
  protein: number;
  carbs: number;
  fats: number;
  date?: string;
}

export interface WorkoutEntry {
  name: string;
  sets: number;
  reps: number;
  weight: number;
}

export interface Workout {
  id: string;
  name: string;
  date: string;
  exercises: WorkoutEntry[];
}

export interface ProgressMacros {
  protein: number;
  carbs: number;
  fats: number;
}

export interface ProgressEntry {
  calories: number[];
  weight: number[];
  workouts: number[];
  macros: ProgressMacros;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

// ---- Firestore document types (MVP collections) ----

/** users/{uid} - already defined as FirestoreProfile above. */

/** meals/{mealId} */
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export interface FirestoreMeal {
  id: string;
  uid: string;
  dateKey: string;
  mealType: MealType;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFats: number;
  createdAt: string;
  updatedAt: string;
}

/** meal_items/{itemId} */
export type MealItemSource = 'manual' | 'api';

/** Normalized result from nutrition search (any provider). */
export type NutritionSourceProvider = 'nutritionix';

export interface SearchFoodResult {
  id: string;
  name: string;
  brand?: string;
  servingLabel?: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  quantityDefault?: number;
  sourceProvider: NutritionSourceProvider;
  rawReference?: Record<string, unknown>;
}

export interface FirestoreMealItem {
  id: string;
  uid: string;
  mealId: string;
  dateKey: string;
  mealType: MealType;
  name: string;
  brand?: string;
  servingLabel?: string;
  quantity: number;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  source: MealItemSource;
  createdAt: string;
  updatedAt: string;
}

/** workouts/{workoutId} */
export interface FirestoreWorkout {
  id: string;
  uid: string;
  name: string;
  performedAt: string;
  durationMinutes?: number;
  notes?: string;
  totalVolume?: number;
  createdAt: string;
  updatedAt: string;
}

/** workout_entries/{entryId} */
export interface FirestoreWorkoutEntry {
  id: string;
  uid: string;
  workoutId: string;
  exerciseName: string;
  setNumber: number;
  reps: number;
  weight: number;
  restSeconds?: number;
  createdAt: string;
  updatedAt: string;
}

/** progress_entries/{entryId} - one document per user per dateKey for daily rollup. */
export interface FirestoreProgressEntry {
  id: string;
  uid: string;
  dateKey: string;
  weightKg?: number;
  caloriesConsumed?: number;
  proteinConsumed?: number;
  carbsConsumed?: number;
  fatsConsumed?: number;
  workoutCompleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

/** ai_messages/{messageId} */
export type AIMessageRole = 'user' | 'assistant' | 'system';

export interface FirestoreAIMessage {
  id: string;
  uid: string;
  role: AIMessageRole;
  content: string;
  createdAt: string;
  conversationId?: string;
  metadata?: Record<string, unknown>;
}

/** subscriptions/{uid} */
export interface FirestoreSubscription {
  uid: string;
  isPremium: boolean;
  entitlement: string;
  status: string;
  provider: string;
  currentPeriodEnd?: string;
  createdAt: string;
  updatedAt: string;
}
