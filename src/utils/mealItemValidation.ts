/**
 * Lightweight validation for manual meal item form.
 */

import type { ValidationResult } from './validation';

function parseNum(s: string): number | null {
  const n = parseFloat(s.trim());
  return Number.isFinite(n) ? n : null;
}

export function validateFoodName(value: string): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) return { valid: false, error: 'Food name is required' };
  return { valid: true };
}

export function validateQuantity(value: string): ValidationResult {
  const n = parseNum(value);
  if (n === null) return { valid: false, error: 'Enter a valid quantity' };
  if (n <= 0 || n > 1000) return { valid: false, error: 'Quantity must be between 0.1 and 1000' };
  return { valid: true };
}

export function validateCalories(value: string): ValidationResult {
  const n = parseNum(value);
  if (n === null) return { valid: false, error: 'Enter valid calories' };
  if (n < 0 || n > 10000) return { valid: false, error: 'Calories must be 0–10000' };
  return { valid: true };
}

export function validateMacro(value: string, label: string): ValidationResult {
  const n = parseNum(value);
  if (n === null) return { valid: false, error: `Enter valid ${label} (g)` };
  if (n < 0 || n > 1000) return { valid: false, error: `${label} must be 0–1000 g` };
  return { valid: true };
}
