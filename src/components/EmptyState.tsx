import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '../theme/theme';

type EmptyStateProps = {
  message: string;
  subMessage?: string;
};

const EmptyState: React.FC<EmptyStateProps> = ({ message, subMessage }) => (
  <View style={styles.container}>
    <Text style={styles.message}>{message}</Text>
    {subMessage ? <Text style={styles.subMessage}>{subMessage}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  subMessage: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    fontSize: 14,
    textAlign: 'center',
  },
});

export default EmptyState;
