import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, spacing } from '../theme/theme';

type LoadingSpinnerProps = {
  size?: 'small' | 'large';
};

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = 'large' }) => (
  <View style={styles.container}>
    <ActivityIndicator size={size} color={colors.accent} />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
});

export default LoadingSpinner;
