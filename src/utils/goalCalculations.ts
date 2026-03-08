/**
 * Deterministic goal calculations: BMR (Mifflin-St Jeor), TDEE, calorie adjustment, macros.
 * All inputs/outputs in metric (kg, cm). Pure functions, no side effects.
 */

import type { GoalType, ActivityLevel, Gender } from '../types';

/** Activity multipliers for TDEE (maintenance). */
const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
  athlete: 1.9,
};

/** Mifflin-St Jeor BMR: calories at rest. */
export function bmrMifflinStJeor(weightKg: number, heightCm: number, age: number, gender: Gender): number {
  if (gender === 'female') {
    return 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  }
  return 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
}

/** TDEE = BMR * activity factor (maintenance calories). */
export function tdee(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_FACTORS[activityLevel]);
}

/** Calorie adjustment by goal type (deficit/surplus from maintenance). */
const CALORIE_ADJUSTMENTS: Record<GoalType, number> = {
  fat_loss: -400,
  muscle_gain: 300,
  maintenance: 0,
  strength: 150,
};

export function targetCaloriesFromTdee(tdeeValue: number, goalType: GoalType): number {
  return Math.max(1200, Math.round(tdeeValue + CALORIE_ADJUSTMENTS[goalType]));
}

/** Protein per kg body weight by goal (g). */
const PROTEIN_PER_KG: Record<GoalType, number> = {
  fat_loss: 2.2,
  muscle_gain: 2.0,
  maintenance: 1.6,
  strength: 2.0,
};

/** Fat as fraction of calories (then carbs fill the rest). */
const FAT_FRACTION: Record<GoalType, number> = {
  fat_loss: 0.28,
  muscle_gain: 0.25,
  maintenance: 0.28,
  strength: 0.27,
};

const CAL_PER_G_PROTEIN = 4;
const CAL_PER_G_CARB = 4;
const CAL_PER_G_FAT = 9;

export interface MacroTargets {
  protein: number;
  carbs: number;
  fat: number;
}

/** Derive macro targets (g) from calorie target and goal type. */
export function macroTargets(
  targetCalories: number,
  weightKg: number,
  goalType: GoalType
): MacroTargets {
  const protein = Math.round(PROTEIN_PER_KG[goalType] * weightKg);
  const proteinCal = protein * CAL_PER_G_PROTEIN;
  const fatCal = Math.round(targetCalories * FAT_FRACTION[goalType]);
  const fat = Math.round(fatCal / CAL_PER_G_FAT);
  const remainingCal = targetCalories - proteinCal - fat * CAL_PER_G_FAT;
  const carbs = Math.max(0, Math.round(remainingCal / CAL_PER_G_CARB));
  return { protein, carbs, fat };
}

export interface GoalCalculationInput {
  goalType: GoalType;
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
}

export interface GoalCalculationResult {
  targetCalories: number;
  proteinTarget: number;
  carbTarget: number;
  fatTarget: number;
}

/** Full pipeline: BMR -> TDEE -> target calories -> macros. */
export function calculateGoal(input: GoalCalculationInput): GoalCalculationResult {
  const bmr = bmrMifflinStJeor(input.weightKg, input.heightCm, input.age, input.gender);
  const maintenance = tdee(bmr, input.activityLevel);
  const targetCal = targetCaloriesFromTdee(maintenance, input.goalType);
  const macros = macroTargets(targetCal, input.weightKg, input.goalType);
  return {
    targetCalories: targetCal,
    proteinTarget: macros.protein,
    carbTarget: macros.carbs,
    fatTarget: macros.fat,
  };
}
