import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { colors, typography, spacing } from '../theme/theme';
import InputField from '../components/InputField';
import PrimaryButton from '../components/PrimaryButton';
import Card from '../components/Card';
import { useAuth } from '../context/AuthContext';
import { goalsRepository } from '../services/repositories/goalsRepository';
import { userRepository } from '../services/repositories/userRepository';
import { calculateGoal } from '../utils/goalCalculations';
import {
  validateAge,
  validateHeightCm,
  validateWeightKg,
  validateTargetWeightKg,
  GOAL_TYPES,
  GENDERS,
  ACTIVITY_LEVELS,
} from '../utils/goalValidation';
import type { GoalType, Gender, ActivityLevel } from '../types';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  scroll: {
    paddingBottom: spacing.xxl,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  sectionLabel: {
    ...typography.h3,
    color: colors.accent,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  error: {
    ...typography.body,
    color: colors.error,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  chipSelected: {
    borderColor: colors.accent,
    backgroundColor: 'rgba(0, 255, 176, 0.12)',
  },
  chipText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.accent,
  },
  resultBox: {
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.card,
    borderRadius: 8,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: spacing.xs,
  },
  resultLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  resultValue: {
    ...typography.h3,
    color: colors.accent,
  },
});

function parseNum(s: string): number {
  const n = parseFloat(s.trim());
  return Number.isFinite(n) ? n : 0;
}

export default function GoalSetup() {
  const { user, refreshProfile, clearError } = useAuth();
  const [goalType, setGoalType] = useState<GoalType>('maintenance');
  const [gender, setGender] = useState<Gender>('other');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderately_active');
  const [age, setAge] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [targetWeightKg, setTargetWeightKg] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const ageNum = parseNum(age);
  const heightNum = parseNum(heightCm);
  const weightNum = parseNum(weightKg);
  const targetNum = parseNum(targetWeightKg);

  const canCalculate =
    ageNum >= 13 &&
    ageNum <= 120 &&
    heightNum >= 100 &&
    heightNum <= 250 &&
    weightNum >= 30 &&
    weightNum <= 300 &&
    targetNum >= 30 &&
    targetNum <= 300;

  const result = canCalculate
    ? calculateGoal({
        goalType,
        age: ageNum,
        gender,
        heightCm: heightNum,
        weightKg: weightNum,
        targetWeightKg: targetNum,
        activityLevel,
      })
    : null;

  const validateAll = useCallback((): boolean => {
    clearError();
    setFieldError(null);
    setSaveError(null);
    const a = validateAge(age);
    if (!a.valid) {
      setFieldError(a.error ?? 'Invalid age');
      return false;
    }
    const h = validateHeightCm(heightCm);
    if (!h.valid) {
      setFieldError(h.error ?? 'Invalid height');
      return false;
    }
    const w = validateWeightKg(weightKg);
    if (!w.valid) {
      setFieldError(w.error ?? 'Invalid weight');
      return false;
    }
    const t = validateTargetWeightKg(targetWeightKg, weightNum, goalType);
    if (!t.valid) {
      setFieldError(t.error ?? 'Invalid target weight');
      return false;
    }
    return true;
  }, [age, heightCm, weightKg, targetWeightKg, weightNum, goalType, clearError]);

  const handleSave = useCallback(async () => {
    if (!user || !result) return;
    if (!validateAll()) return;
    setSaving(true);
    setSaveError(null);
    try {
      const saveResult = await goalsRepository.save(user.id, {
        goalType,
        age: ageNum,
        gender,
        heightCm: heightNum,
        weightKg: weightNum,
        targetWeightKg: targetNum,
        activityLevel,
        targetCalories: result.targetCalories,
        proteinTarget: result.proteinTarget,
        carbTarget: result.carbTarget,
        fatTarget: result.fatTarget,
      });
      if (!saveResult.success) {
        setSaveError(saveResult.error);
        return;
      }
      const profileResult = await userRepository.updateProfile(user.id, { onboardingCompleted: true });
      if (!profileResult.success) {
        setSaveError(profileResult.error ?? 'Goal saved but could not complete onboarding. Try again.');
        return;
      }
      await refreshProfile();
    } finally {
      setSaving(false);
    }
  }, [
    user,
    result,
    validateAll,
    goalType,
    gender,
    activityLevel,
    ageNum,
    heightNum,
    weightNum,
    targetNum,
    refreshProfile,
  ]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Set your goals</Text>
      {(fieldError || saveError) ? (
        <Text style={styles.error}>{fieldError ?? saveError ?? ''}</Text>
      ) : null}

      <Text style={styles.sectionLabel}>Goal type</Text>
      <View style={styles.row}>
        {GOAL_TYPES.map(({ value, label }) => (
          <TouchableOpacity
            key={value}
            style={[styles.chip, goalType === value && styles.chipSelected]}
            onPress={() => setGoalType(value)}
          >
            <Text style={[styles.chipText, goalType === value && styles.chipTextSelected]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.sectionLabel}>Gender</Text>
      <View style={styles.row}>
        {GENDERS.map(({ value, label }) => (
          <TouchableOpacity
            key={value}
            style={[styles.chip, gender === value && styles.chipSelected]}
            onPress={() => setGender(value)}
          >
            <Text style={[styles.chipText, gender === value && styles.chipTextSelected]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <InputField label="Age" value={age} onChangeText={setAge} placeholder="e.g. 28" keyboardType="numeric" />
      <InputField label="Height (cm)" value={heightCm} onChangeText={setHeightCm} placeholder="e.g. 175" keyboardType="numeric" />
      <InputField label="Weight (kg)" value={weightKg} onChangeText={setWeightKg} placeholder="e.g. 75" keyboardType="numeric" />
      <InputField label="Target weight (kg)" value={targetWeightKg} onChangeText={setTargetWeightKg} placeholder="e.g. 70" keyboardType="numeric" />

      <Text style={styles.sectionLabel}>Activity level</Text>
      <View style={styles.row}>
        {ACTIVITY_LEVELS.map(({ value, label }) => (
          <TouchableOpacity
            key={value}
            style={[styles.chip, activityLevel === value && styles.chipSelected]}
            onPress={() => setActivityLevel(value)}
          >
            <Text style={[styles.chipText, activityLevel === value && styles.chipTextSelected]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {result ? (
        <Card style={styles.resultBox}>
          <Text style={styles.sectionLabel}>Your targets</Text>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Calories</Text>
            <Text style={styles.resultValue}>{result.targetCalories} kcal</Text>
          </View>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Protein</Text>
            <Text style={styles.resultValue}>{result.proteinTarget}g</Text>
          </View>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Carbs</Text>
            <Text style={styles.resultValue}>{result.carbTarget}g</Text>
          </View>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Fat</Text>
            <Text style={styles.resultValue}>{result.fatTarget}g</Text>
          </View>
        </Card>
      ) : null}

      <PrimaryButton
        title={saving ? 'Saving…' : 'Save and continue'}
        onPress={handleSave}
        disabled={!result || saving}
      />
    </ScrollView>
  );
}
