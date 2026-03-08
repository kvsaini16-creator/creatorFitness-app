import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing, borderRadius, typography } from '../theme/theme';

type Props = {
  name: string;
  date: string;
  exercises: string;
  style?: ViewStyle;
};

const WorkoutRow: React.FC<Props> = ({ name, date, exercises, style }) => (
  <View style={[styles.row, style]}>
    <Text style={styles.name}>{name}</Text>
    <Text style={styles.date}>{date}</Text>
    <Text style={styles.exercises}>{exercises}</Text>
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
  name: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 2,
  },
  date: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
    textAlign: 'right',
  },
  exercises: {
    ...typography.body,
    color: colors.accent,
    flex: 2,
    textAlign: 'right',
  },
});

export default WorkoutRow;
