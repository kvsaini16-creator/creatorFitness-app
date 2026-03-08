import React from 'react';
import { View, Text, StyleSheet, ViewStyle, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography } from '../theme/theme';

type Props = {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  style?: ViewStyle;
  onEdit?: () => void;
  onDelete?: () => void;
};

const MealRow: React.FC<Props> = ({
  name,
  calories,
  protein,
  carbs,
  fats,
  style,
  onEdit,
  onDelete,
}) => (
  <View style={[styles.row, style]}>
    <View style={styles.main}>
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.cals}>{calories} kcal</Text>
      <Text style={styles.macros}>P: {protein}g C: {carbs}g F: {fats}g</Text>
    </View>
    {(onEdit || onDelete) && (
      <View style={styles.actions}>
        {onEdit && (
          <Pressable onPress={onEdit} style={styles.actionBtn} hitSlop={8}>
            <Ionicons name="pencil" size={20} color={colors.accent} />
          </Pressable>
        )}
        {onDelete && (
          <Pressable onPress={onDelete} style={styles.actionBtn} hitSlop={8}>
            <Ionicons name="trash-outline" size={20} color={colors.error} />
          </Pressable>
        )}
      </View>
    )}
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
    marginVertical: 2,
  },
  main: {
    flex: 1,
  },
  name: {
    ...typography.body,
    color: colors.textPrimary,
  },
  cals: {
    ...typography.body,
    color: colors.accent,
    marginTop: 2,
  },
  macros: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionBtn: {
    padding: spacing.xs,
  },
});

export default MealRow;
