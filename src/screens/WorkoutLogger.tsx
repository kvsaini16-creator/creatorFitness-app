/**
 * Workout Logger: create a workout session and add exercise entries.
 * Firestore-backed via workoutsRepository.createWorkoutWithEntries.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { nowISO } from '../utils/dateUtils';
import { workoutsRepository } from '../services/repositories/workoutsRepository';
import {
  validateWorkoutName,
  validateExerciseName,
  validateSetNumber,
  validateReps,
  validateWeight,
  validateRestSeconds,
} from '../utils/workoutValidation';
import Header from '../components/Header';
import Card from '../components/Card';
import InputField from '../components/InputField';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorView from '../components/ErrorView';
import { colors, spacing, typography } from '../theme/theme';

const DEFAULT_WORKOUT_NAME = 'Workout';

export interface ExerciseRowForm {
  id: string;
  exerciseName: string;
  setNumber: string;
  reps: string;
  weight: string;
  restSeconds: string;
}

function nextId() {
  return `row-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createEmptyRow(): ExerciseRowForm {
  return {
    id: nextId(),
    exerciseName: '',
    setNumber: '1',
    reps: '',
    weight: '',
    restSeconds: '',
  };
}

export default function WorkoutLoggerScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const uid = user?.id ?? null;

  const [workoutName, setWorkoutName] = useState('');
  const [entries, setEntries] = useState<ExerciseRowForm[]>(() => [createEmptyRow()]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const addRow = useCallback(() => {
    setEntries((prev) => [...prev, createEmptyRow()]);
  }, []);

  const removeRow = useCallback((id: string) => {
    setEntries((prev) => (prev.length <= 1 ? prev : prev.filter((e) => e.id !== id)));
  }, []);

  const updateRow = useCallback((id: string, field: keyof ExerciseRowForm, value: string) => {
    setEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, [field]: value } : e))
    );
  }, []);

  const nameToSave = workoutName.trim() || DEFAULT_WORKOUT_NAME;
  const nameValid = validateWorkoutName(workoutName.trim() || DEFAULT_WORKOUT_NAME);

  const entriesValid = entries.every((e) => {
    return (
      validateExerciseName(e.exerciseName).valid &&
      validateSetNumber(e.setNumber).valid &&
      validateReps(e.reps).valid &&
      validateWeight(e.weight).valid &&
      validateRestSeconds(e.restSeconds).valid
    );
  });

  const hasAtLeastOneEntry = entries.length > 0 && entries.some((e) => e.exerciseName.trim() && e.reps.trim() && e.weight.trim());
  const canSave = nameValid.valid && entriesValid && hasAtLeastOneEntry && !saving && uid;

  const handleSave = async () => {
    if (!uid || !canSave) return;

    const payloadEntries = entries
      .filter((e) => e.exerciseName.trim() && e.setNumber.trim() && e.reps.trim() && e.weight.trim())
      .map((e) => ({
        exerciseName: e.exerciseName.trim(),
        setNumber: Math.max(1, Math.floor(parseFloat(e.setNumber) || 1)),
        reps: Math.max(0, Math.floor(parseFloat(e.reps) || 0)),
        weight: Math.max(0, parseFloat(e.weight) || 0),
        restSeconds: e.restSeconds.trim() ? Math.max(0, Math.floor(parseFloat(e.restSeconds) || 0)) : undefined,
      }));

    if (payloadEntries.length === 0) {
      setSaveError('Add at least one exercise with name, reps, and weight.');
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      const res = await workoutsRepository.createWorkoutWithEntries(uid, {
        name: nameToSave,
        performedAt: nowISO(),
        entries: payloadEntries,
      });

      if (res.success) {
        navigation.goBack();
        return;
      }
      setSaveError(res.error);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Failed to save workout');
    } finally {
      setSaving(false);
    }
  };

  if (!uid) {
    return (
      <View style={styles.container}>
        <Header title="Log Workout" right={<Text style={styles.cancel} onPress={() => navigation.goBack()}>Cancel</Text>} />
        <ErrorView message="You must be signed in to log a workout." />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={80}
    >
      <Header
        title="Log Workout"
        right={<Text style={styles.cancel} onPress={() => navigation.goBack()}>Cancel</Text>}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={styles.card}>
          <InputField
            label="Workout name"
            value={workoutName}
            onChangeText={setWorkoutName}
            placeholder={DEFAULT_WORKOUT_NAME}
            autoCapitalize="words"
          />
          {!nameValid.valid && workoutName.length > 0 && (
            <Text style={styles.error}>{nameValid.error}</Text>
          )}

          <Text style={styles.sectionLabel}>Exercises</Text>
          {entries.map((row) => (
            <View key={row.id} style={styles.entryBlock}>
              <View style={styles.entryHeader}>
                <Text style={styles.entryTitle}>Exercise</Text>
                {entries.length > 1 && (
                  <Pressable onPress={() => removeRow(row.id)} hitSlop={8}>
                    <Text style={styles.removeBtn}>Remove</Text>
                  </Pressable>
                )}
              </View>
              <InputField
                value={row.exerciseName}
                onChangeText={(v) => updateRow(row.id, 'exerciseName', v)}
                placeholder="e.g. Bench Press"
                autoCapitalize="words"
              />
              <View style={styles.row2}>
                <View style={styles.half}>
                  <InputField
                    label="Set #"
                    value={row.setNumber}
                    onChangeText={(v) => updateRow(row.id, 'setNumber', v)}
                    placeholder="1"
                    keyboardType="number-pad"
                  />
                </View>
                <View style={styles.half}>
                  <InputField
                    label="Reps"
                    value={row.reps}
                    onChangeText={(v) => updateRow(row.id, 'reps', v)}
                    placeholder="10"
                    keyboardType="number-pad"
                  />
                </View>
              </View>
              <View style={styles.row2}>
                <View style={styles.half}>
                  <InputField
                    label="Weight (kg)"
                    value={row.weight}
                    onChangeText={(v) => updateRow(row.id, 'weight', v)}
                    placeholder="0"
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={styles.half}>
                  <InputField
                    label="Rest (sec)"
                    value={row.restSeconds}
                    onChangeText={(v) => updateRow(row.id, 'restSeconds', v)}
                    placeholder="Optional"
                    keyboardType="number-pad"
                  />
                </View>
              </View>
            </View>
          ))}

          <SecondaryButton title="+ Add exercise" onPress={addRow} style={styles.addBtn} />

          {saveError && <Text style={styles.error}>{saveError}</Text>}

          <PrimaryButton
            title={saving ? 'Saving…' : 'Save workout'}
            onPress={handleSave}
            disabled={!canSave}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  cancel: { ...typography.body, color: colors.accent },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: 40 },
  card: { padding: spacing.md },
  sectionLabel: { ...typography.h3, color: colors.accent, marginBottom: spacing.sm },
  entryBlock: { marginBottom: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  entryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  entryTitle: { ...typography.body, color: colors.textSecondary },
  removeBtn: { ...typography.body, color: colors.error },
  row2: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  addBtn: { marginBottom: spacing.sm },
  error: { ...typography.body, color: colors.error, marginBottom: spacing.sm },
});
