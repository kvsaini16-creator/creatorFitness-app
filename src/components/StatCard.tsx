import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, borderRadius, shadow, typography } from '../theme/theme';

type Props = {
  label: string;
  value: string | number;
  unit?: string;
  style?: ViewStyle;
};

const StatCard: React.FC<Props> = ({ label, value, unit, style }) => (
  <View style={[styles.card, style]}>
    <Text style={styles.value}>{value}{unit && <Text style={styles.unit}> {unit}</Text>}</Text>
    <Text style={styles.label}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    ...shadow.card,
    alignItems: 'center',
    padding: 16,
    margin: 4,
  },
  value: {
    ...typography.stat,
    color: colors.accent,
  },
  unit: {
    ...typography.h3,
    color: colors.textSecondary,
  },
  label: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: 4,
  },
});

export default StatCard;
