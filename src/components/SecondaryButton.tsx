import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing, borderRadius, typography } from '../theme/theme';

type Props = {
  title: string;
  onPress: () => void;
  style?: ViewStyle;
  disabled?: boolean;
};

const SecondaryButton: React.FC<Props> = ({ title, onPress, style, disabled }) => (
  <TouchableOpacity
    style={[styles.button, style, disabled && { opacity: 0.5 }]}
    onPress={onPress}
    activeOpacity={0.8}
    disabled={disabled}
  >
    <Text style={styles.text}>{title}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.card,
    borderColor: colors.accent,
    borderWidth: 2,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  text: {
    ...typography.h3,
    color: colors.accent,
  },
});

export default SecondaryButton;
