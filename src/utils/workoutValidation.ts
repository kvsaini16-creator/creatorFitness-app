/**
 * Lightweight validation for workout logger form.
 */

import type { ValidationResult } from './validation';

function parseNum(s: string): number | null {
  const n = parseFloat(s.trim());
  return Number.isFinite(n) ? n : null;
}

export function validateWorkoutName(value: string): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) return { valid: false, error: 'Workout name is required' };
  return { valid: true };
}

export function validateExerciseName(value: string): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) return { valid: false, error: 'Exercise name is required' };
  return { valid: true };
}

export function validateSetNumber(value: string): ValidationResult {
  const n = parseNum(value);
  if (n === null) return { valid: false, error: 'Enter a valid set number' };
  if (n < 1 || n > 100) return { valid: false, error: 'Set number must be 1–100' };
  return { valid: true };
}

export function validateReps(value: string): ValidationResult {
  const n = parseNum(value);
  if (n === null) return { valid: false, error: 'Enter valid reps' };
  if (n < 0 || n > 999) return { valid: false, error: 'Reps must be 0–999' };
  return { valid: true };
}

export function validateWeight(value: string): ValidationResult {
  const n = parseNum(value);
  if (n === null) return { valid: false, error: 'Enter valid weight' };
  if (n < 0 || n > 9999) return { valid: false, error: 'Weight must be 0–9999' };
  return { valid: true };
}

export function validateRestSeconds(value: string): ValidationResult {
  if (!value.trim()) return { valid: true };
  const n = parseNum(value);
  if (n === null) return { valid: false, error: 'Enter valid rest seconds' };
  if (n < 0 || n > 9999) return { valid: false, error: 'Rest must be 0–9999' };
  return { valid: true };
}
