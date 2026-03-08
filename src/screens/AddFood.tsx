/**
 * Add or edit food. Supports search (nutrition API) and manual entry.
 * Route params: initialMealType, mealId (for add), mealItemId (for edit), mode.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useAuth } from '../context/AuthContext';
import { todayDateKey } from '../utils/dateUtils';
import { mealsRepository } from '../services/repositories/mealsRepository';
import {
  validateFoodName,
  validateQuantity,
  validateCalories,
  validateMacro,
} from '../utils/mealItemValidation';
import { useFoodSearch } from '../hooks/useFoodSearch';
import type { MealType } from '../types';
import type { SearchFoodResult } from '../types';
import type { RootStackParamList } from '../types/navigation';
import Header from '../components/Header';
import Card from '../components/Card';
import InputField from '../components/InputField';
import PrimaryButton from '../components/PrimaryButton';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorView from '../components/ErrorView';
import EmptyState from '../components/EmptyState';
import { colors, spacing, typography } from '../theme/theme';

const MEAL_TYPE_OPTIONS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snacks', label: 'Snacks' },
];

type Route = RouteProp<RootStackParamList, 'AddFood'>;
type Nav = StackNavigationProp<RootStackParamList, 'AddFood'>;

type CreateStep = 'search' | 'manual' | 'preview';

export default function AddFoodScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const { user } = useAuth();
  const uid = user?.id ?? null;

  const {
    initialMealType = 'breakfast',
    mealId: paramMealId,
    mealItemId,
    mode = mealItemId ? 'edit' : 'create',
  } = route.params ?? {};

  // Manual form state
  const [name, setName] = useState('');
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [quantity, setQuantity] = useState('1');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');
  const [brand, setBrand] = useState('');
  const [servingLabel, setServingLabel] = useState('');

  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!mealItemId);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Create flow: search vs manual vs preview
  const [createStep, setCreateStep] = useState<CreateStep>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedFood, setSelectedFood] = useState<SearchFoodResult | null>(null);
  const [previewQuantity, setPreviewQuantity] = useState('1');

  const {
    results,
    isLoading: searchLoading,
    error: searchError,
    search: runSearch,
    retry: searchRetry,
    clearResults,
    isConfigured: searchConfigured,
  } = useFoodSearch();

  // Default create step: search if API configured, else manual
  useEffect(() => {
    if (mode === 'create' && createStep === 'search' && !searchConfigured) {
      setCreateStep('manual');
    }
  }, [mode, createStep, searchConfigured]);

  const loadItem = useCallback(async () => {
    if (!mealItemId || !uid) return;
    setLoading(true);
    setLoadError(null);
    const res = await mealsRepository.getMealItem(mealItemId);
    setLoading(false);
    if (!res.success) {
      setLoadError(res.error);
      return;
    }
    const item = res.data;
    setName(item.name);
    setMealType(item.mealType);
    setQuantity(String(item.quantity));
    setCalories(String(item.calories));
    setProtein(String(item.protein));
    setCarbs(String(item.carbs));
    setFats(String(item.fats));
    setBrand(item.brand ?? '');
    setServingLabel(item.servingLabel ?? '');
  }, [mealItemId, uid]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  const qNum = parseFloat(quantity) || 0;
  const calNum = parseFloat(calories) || 0;
  const protNum = parseFloat(protein) || 0;
  const carbNum = parseFloat(carbs) || 0;
  const fatNum = parseFloat(fats) || 0;

  const nameValid = validateFoodName(name);
  const quantityValid = validateQuantity(quantity);
  const caloriesValid = validateCalories(calories);
  const proteinValid = validateMacro(protein, 'Protein');
  const carbsValid = validateMacro(carbs, 'Carbs');
  const fatsValid = validateMacro(fats, 'Fats');

  const isValid =
    nameValid.valid &&
    quantityValid.valid &&
    caloriesValid.valid &&
    proteinValid.valid &&
    carbsValid.valid &&
    fatsValid.valid;

  const previewQtyValid = validateQuantity(previewQuantity);
  const previewQtyNum = parseFloat(previewQuantity) || 0;

  const handleSaveManual = async () => {
    if (!uid || !isValid || saving) return;
    setSaving(true);
    setSaveError(null);
    const dateKey = todayDateKey();
    try {
      if (mode === 'edit' && mealItemId) {
        const res = await mealsRepository.updateMealItem(mealItemId, {
          name: name.trim(),
          quantity: qNum,
          calories: calNum,
          protein: protNum,
          carbs: carbNum,
          fats: fatNum,
          brand: brand.trim() || undefined,
          servingLabel: servingLabel.trim() || undefined,
        });
        if (res.success) {
          navigation.goBack();
          return;
        }
        setSaveError(res.error);
      } else {
        let targetMealId: string;
        if (paramMealId) {
          targetMealId = paramMealId;
        } else {
          const ensureRes = await mealsRepository.ensureMeal(uid, dateKey, mealType);
          if (!ensureRes.success) {
            setSaveError(ensureRes.error);
            setSaving(false);
            return;
          }
          targetMealId = ensureRes.data.id;
        }
        const addRes = await mealsRepository.addMealItem(uid, targetMealId, {
          dateKey,
          mealType,
          name: name.trim(),
          quantity: qNum,
          calories: calNum,
          protein: protNum,
          carbs: carbNum,
          fats: fatNum,
          source: 'manual',
          brand: brand.trim() || undefined,
          servingLabel: servingLabel.trim() || undefined,
        });
        if (addRes.success) {
          navigation.goBack();
          return;
        }
        setSaveError(addRes.error);
      }
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleSearch = () => {
    setHasSearched(true);
    runSearch(searchQuery);
  };

  const handleSelectResult = (food: SearchFoodResult) => {
    setSelectedFood(food);
    setPreviewQuantity(String(food.quantityDefault ?? 1));
    setMealType(initialMealType);
    setCreateStep('preview');
  };

  const handleAddFromPreview = async () => {
    if (!uid || !selectedFood || !previewQtyValid.valid || previewQtyNum <= 0 || saving) return;
    setSaving(true);
    setSaveError(null);
    const dateKey = todayDateKey();
    try {
      const res = await mealsRepository.addMealItemFromSearch(
        uid,
        dateKey,
        mealType,
        selectedFood,
        previewQtyNum,
        paramMealId
      );
      if (res.success) {
        navigation.goBack();
        return;
      }
      setSaveError(res.error);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleBackFromPreview = () => {
    setSelectedFood(null);
    setCreateStep('search');
  };

  // ----- Edit mode: load item then show manual form -----
  if (loading) {
    return (
      <View style={styles.container}>
        <Header title="Edit Food" />
        <LoadingSpinner />
      </View>
    );
  }

  if (loadError && mode === 'edit') {
    return (
      <View style={styles.container}>
        <Header title="Edit Food" />
        <ErrorView message={loadError} onRetry={loadItem} />
      </View>
    );
  }

  // ----- Edit mode: manual form only -----
  if (mode === 'edit') {
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}
      >
        <Header title="Edit Food" right={<Text style={styles.cancel} onPress={() => navigation.goBack()}>Cancel</Text>} />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Card style={styles.card}>
            <InputField label="Food name" value={name} onChangeText={setName} placeholder="e.g. Chicken breast" autoCapitalize="sentences" />
            {!nameValid.valid && name.length > 0 && <Text style={styles.error}>{nameValid.error}</Text>}
            <Text style={styles.label}>Meal</Text>
            <View style={styles.mealTypeRow}>
              {MEAL_TYPE_OPTIONS.map((opt) => (
                <Text key={opt.value} style={[styles.mealTypeBtn, mealType === opt.value && styles.mealTypeBtnActive]} onPress={() => setMealType(opt.value)}>{opt.label}</Text>
              ))}
            </View>
            <InputField label="Quantity (servings)" value={quantity} onChangeText={setQuantity} placeholder="1" keyboardType="decimal-pad" />
            {!quantityValid.valid && quantity.length > 0 && <Text style={styles.error}>{quantityValid.error}</Text>}
            <InputField label="Calories (per serving)" value={calories} onChangeText={setCalories} placeholder="0" keyboardType="decimal-pad" />
            {!caloriesValid.valid && calories.length > 0 && <Text style={styles.error}>{caloriesValid.error}</Text>}
            <InputField label="Protein (g per serving)" value={protein} onChangeText={setProtein} placeholder="0" keyboardType="decimal-pad" />
            {!proteinValid.valid && protein.length > 0 && <Text style={styles.error}>{proteinValid.error}</Text>}
            <InputField label="Carbs (g per serving)" value={carbs} onChangeText={setCarbs} placeholder="0" keyboardType="decimal-pad" />
            {!carbsValid.valid && carbs.length > 0 && <Text style={styles.error}>{carbsValid.error}</Text>}
            <InputField label="Fats (g per serving)" value={fats} onChangeText={setFats} placeholder="0" keyboardType="decimal-pad" />
            {!fatsValid.valid && fats.length > 0 && <Text style={styles.error}>{fatsValid.error}</Text>}
            <InputField label="Brand (optional)" value={brand} onChangeText={setBrand} placeholder="Optional" />
            <InputField label="Serving label (optional)" value={servingLabel} onChangeText={setServingLabel} placeholder="e.g. 100g, 1 cup" />
            {saveError && <Text style={styles.error}>{saveError}</Text>}
            <PrimaryButton title={saving ? 'Saving…' : 'Save changes'} onPress={handleSaveManual} disabled={!isValid || saving} />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // ----- Create mode: Preview step (selected search result) -----
  if (mode === 'create' && createStep === 'preview' && selectedFood) {
    const f = selectedFood;
    const totalCal = Math.round(f.calories * previewQtyNum);
    const totalP = Math.round(f.protein * previewQtyNum * 10) / 10;
    const totalC = Math.round(f.carbs * previewQtyNum * 10) / 10;
    const totalF = Math.round(f.fats * previewQtyNum * 10) / 10;
    return (
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={80}>
        <Header title="Add to meal" right={<Text style={styles.cancel} onPress={handleBackFromPreview}>Back</Text>} />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Card style={styles.card}>
            <Text style={styles.previewName}>{f.name}</Text>
            {f.brand ? <Text style={styles.previewBrand}>{f.brand}</Text> : null}
            {f.servingLabel ? <Text style={styles.previewServing}>{f.servingLabel} per serving</Text> : null}
            <View style={styles.previewMacros}>
              <Text style={styles.previewMacroText}>{f.calories} kcal</Text>
              <Text style={styles.previewMacroText}>P: {f.protein}g</Text>
              <Text style={styles.previewMacroText}>C: {f.carbs}g</Text>
              <Text style={styles.previewMacroText}>F: {f.fats}g</Text>
            </View>
            <InputField label="Quantity (servings)" value={previewQuantity} onChangeText={setPreviewQuantity} placeholder="1" keyboardType="decimal-pad" />
            {!previewQtyValid.valid && previewQuantity.length > 0 && <Text style={styles.error}>{previewQtyValid.error}</Text>}
            <Text style={styles.label}>Add to meal</Text>
            <View style={styles.mealTypeRow}>
              {MEAL_TYPE_OPTIONS.map((opt) => (
                <Text key={opt.value} style={[styles.mealTypeBtn, mealType === opt.value && styles.mealTypeBtnActive]} onPress={() => setMealType(opt.value)}>{opt.label}</Text>
              ))}
            </View>
            {previewQtyNum > 0 && (
              <Text style={styles.previewTotals}>Total: {totalCal} kcal · P: {totalP}g C: {totalC}g F: {totalF}g</Text>
            )}
            {saveError && <Text style={styles.error}>{saveError}</Text>}
            <PrimaryButton title={saving ? 'Adding…' : 'Add to meal'} onPress={handleAddFromPreview} disabled={!previewQtyValid.valid || previewQtyNum <= 0 || saving} />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // ----- Create mode: Search step -----
  if (mode === 'create' && createStep === 'search') {
    return (
      <View style={styles.container}>
        <Header title="Add Food" right={<Text style={styles.cancel} onPress={() => navigation.goBack()}>Cancel</Text>} />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Card style={styles.card}>
            <View style={styles.toggleRow}>
              <Text style={[styles.toggleBtn, styles.toggleBtnActive]}>Search</Text>
              <Text style={styles.toggleBtn} onPress={() => { clearResults(); setCreateStep('manual'); }}>Manual entry</Text>
            </View>
            {!searchConfigured && (
              <Text style={styles.configHint}>Food search is not configured. Add Nutritionix keys in .env or use manual entry.</Text>
            )}
            <InputField label="Search food" value={searchQuery} onChangeText={setSearchQuery} placeholder="e.g. chicken breast, 1 cup rice" autoCapitalize="none" />
            <PrimaryButton title="Search" onPress={handleSearch} disabled={!searchQuery.trim() || searchLoading} />
            {searchLoading && <LoadingSpinner />}
            {searchError && !searchLoading && (
              <ErrorView message={searchError} onRetry={searchRetry} />
            )}
            {!searchLoading && !searchError && results.length === 0 && hasSearched && (
              <EmptyState message="No results. Try different words or add manually." />
            )}
            {!searchLoading && results.length > 0 && (
              <>
                <Text style={styles.resultsLabel}>Tap to add</Text>
                {results.map((item) => (
                  <Pressable key={item.id} style={styles.resultRow} onPress={() => handleSelectResult(item)}>
                    <Text style={styles.resultName}>{item.name}</Text>
                    {item.brand ? <Text style={styles.resultBrand}>{item.brand}</Text> : null}
                    <Text style={styles.resultCals}>{item.calories} kcal · P: {item.protein}g C: {item.carbs}g F: {item.fats}g</Text>
                  </Pressable>
                ))}
              </>
            )}
          </Card>
        </ScrollView>
      </View>
    );
  }

  // ----- Create mode: Manual step -----
  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={80}>
      <Header title="Add Food" right={<Text style={styles.cancel} onPress={() => navigation.goBack()}>Cancel</Text>} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleBtn} onPress={() => { setCreateStep('search'); }}>Search</Text>
            <Text style={[styles.toggleBtn, styles.toggleBtnActive]}>Manual entry</Text>
          </View>
          <InputField label="Food name" value={name} onChangeText={setName} placeholder="e.g. Chicken breast" autoCapitalize="sentences" />
          {!nameValid.valid && name.length > 0 && <Text style={styles.error}>{nameValid.error}</Text>}
          <Text style={styles.label}>Meal</Text>
          <View style={styles.mealTypeRow}>
            {MEAL_TYPE_OPTIONS.map((opt) => (
              <Text key={opt.value} style={[styles.mealTypeBtn, mealType === opt.value && styles.mealTypeBtnActive]} onPress={() => setMealType(opt.value)}>{opt.label}</Text>
            ))}
          </View>
          <InputField label="Quantity (servings)" value={quantity} onChangeText={setQuantity} placeholder="1" keyboardType="decimal-pad" />
          {!quantityValid.valid && quantity.length > 0 && <Text style={styles.error}>{quantityValid.error}</Text>}
          <InputField label="Calories (per serving)" value={calories} onChangeText={setCalories} placeholder="0" keyboardType="decimal-pad" />
          {!caloriesValid.valid && calories.length > 0 && <Text style={styles.error}>{caloriesValid.error}</Text>}
          <InputField label="Protein (g per serving)" value={protein} onChangeText={setProtein} placeholder="0" keyboardType="decimal-pad" />
          {!proteinValid.valid && protein.length > 0 && <Text style={styles.error}>{proteinValid.error}</Text>}
          <InputField label="Carbs (g per serving)" value={carbs} onChangeText={setCarbs} placeholder="0" keyboardType="decimal-pad" />
          {!carbsValid.valid && carbs.length > 0 && <Text style={styles.error}>{carbsValid.error}</Text>}
          <InputField label="Fats (g per serving)" value={fats} onChangeText={setFats} placeholder="0" keyboardType="decimal-pad" />
          {!fatsValid.valid && fats.length > 0 && <Text style={styles.error}>{fatsValid.error}</Text>}
          <InputField label="Brand (optional)" value={brand} onChangeText={setBrand} placeholder="Optional" />
          <InputField label="Serving label (optional)" value={servingLabel} onChangeText={setServingLabel} placeholder="e.g. 100g, 1 cup" />
          {saveError && <Text style={styles.error}>{saveError}</Text>}
          <PrimaryButton title={saving ? 'Saving…' : 'Add food'} onPress={handleSaveManual} disabled={!isValid || saving} />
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
  label: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.xs },
  mealTypeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  mealTypeBtn: { ...typography.body, color: colors.textSecondary, backgroundColor: colors.card, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 8 },
  mealTypeBtnActive: { color: colors.background, backgroundColor: colors.accent },
  error: { ...typography.body, color: colors.error, marginBottom: spacing.sm, marginTop: -spacing.xs },
  toggleRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  toggleBtn: { ...typography.body, color: colors.textSecondary },
  toggleBtnActive: { color: colors.accent, fontWeight: '600' },
  configHint: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
  resultsLabel: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
  resultRow: { backgroundColor: colors.card, borderRadius: 8, padding: spacing.md, marginBottom: spacing.sm },
  resultName: { ...typography.h3, color: colors.textPrimary },
  resultBrand: { ...typography.body, color: colors.textSecondary, marginTop: 2 },
  resultCals: { ...typography.body, color: colors.accent, marginTop: 4 },
  previewName: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.xs },
  previewBrand: { ...typography.body, color: colors.textSecondary, marginBottom: 2 },
  previewServing: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
  previewMacros: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.md },
  previewMacroText: { ...typography.body, color: colors.accent },
  previewTotals: { ...typography.body, color: colors.textPrimary, marginBottom: spacing.sm },
});
