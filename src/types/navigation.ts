/**
 * Centralized navigation and route param types.
 * Extend as you add stack/tab screens.
 */

import type { MealType } from './domain';

export type RootStackParamList = {
  MainTabs: undefined;
  AICoach: undefined;
  Settings: undefined;
  GoalSetup: undefined;
  AddFood: {
    initialMealType?: MealType;
    mealId?: string;
    mealItemId?: string;
    mode?: 'create' | 'edit';
  };
  WorkoutLogger: undefined;
};

export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Signup: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Meals: undefined;
  Workouts: undefined;
  Progress: undefined;
  Profile: undefined;
};

export type RootStackRouteName = keyof RootStackParamList;
export type AuthStackRouteName = keyof AuthStackParamList;
export type MainTabRouteName = keyof MainTabParamList;
