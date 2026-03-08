/**
 * Lightweight validation for goal setup form.
 */

import type { GoalType, ActivityLevel, Gender } from '../types';
import type { ValidationResult } from './validation';

const MIN_AGE = 13;
const MAX_AGE = 120;
const MIN_HEIGHT_CM = 100;
const MAX_HEIGHT_CM = 250;
const MIN_WEIGHT_KG = 30;
const MAX_WEIGHT_KG = 300;

function parseNum(s: string): number | null {
  const n = parseFloat(s.trim());
  return Number.isFinite(n) ? n : null;
}

export function validateAge(value: string): ValidationResult {
  const n = parseNum(value);
  if (n === null) return { valid: false, error: 'Enter a valid age' };
  if (n < MIN_AGE || n > MAX_AGE) return { valid: false, error: `Age must be between ${MIN_AGE} and ${MAX_AGE}` };
  return { valid: true };
}

export function validateHeightCm(value: string): ValidationResult {
  const n = parseNum(value);
  if (n === null) return { valid: false, error: 'Enter a valid height (cm)' };
  if (n < MIN_HEIGHT_CM || n > MAX_HEIGHT_CM) return { valid: false, error: `Height must be between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm` };
  return { valid: true };
}

export function validateWeightKg(value: string): ValidationResult {
  const n = parseNum(value);
  if (n === null) return { valid: false, error: 'Enter a valid weight (kg)' };
  if (n <= 0 || n > MAX_WEIGHT_KG) return { valid: false, error: `Weight must be between 1 and ${MAX_WEIGHT_KG} kg` };
  return { valid: true };
}

export function validateTargetWeightKg(value: string, currentWeightKg: number, goalType: GoalType): ValidationResult {
  const n = parseNum(value);
  if (n === null) return { valid: false, error: 'Enter a valid target weight (kg)' };
  if (n <= 0 || n > MAX_WEIGHT_KG) return { valid: false, error: `Target weight must be between 1 and ${MAX_WEIGHT_KG} kg` };
  if (goalType === 'fat_loss' && n >= currentWeightKg) return { valid: false, error: 'Target weight should be less than current for fat loss' };
  if (goalType === 'muscle_gain' && n <= currentWeightKg) return { valid: false, error: 'Target weight should be greater than current for muscle gain' };
  return { valid: true };
}

export const GOAL_TYPES: { value: GoalType; label: string }[] = [
  { value: 'fat_loss', label: 'Fat loss' },
  { value: 'muscle_gain', label: 'Muscle gain' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'strength', label: 'Strength' },
];

export const ACTIVITY_LEVELS: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary', label: 'Sedentary' },
  { value: 'lightly_active', label: 'Lightly active' },
  { value: 'moderately_active', label: 'Moderately active' },
  { value: 'very_active', label: 'Very active' },
  { value: 'athlete', label: 'Athlete' },
];

export const GENDERS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];
