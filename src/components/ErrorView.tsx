import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '../theme/theme';

type ErrorViewProps = {
  message: string;
  onRetry?: () => void;
};

const ErrorView: React.FC<ErrorViewProps> = ({ message, onRetry }) => (
  <View style={styles.container}>
    <Text style={styles.message}>{message}</Text>
    {onRetry ? (
      <Text style={styles.retry} onPress={onRetry}>
        Tap to retry
      </Text>
    ) : null}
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
    color: colors.error,
    textAlign: 'center',
  },
  retry: {
    ...typography.body,
    color: colors.accent,
    marginTop: spacing.sm,
  },
});

export default ErrorView;
