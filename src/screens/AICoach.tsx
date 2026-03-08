import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { colors, typography, spacing } from '../theme/theme';

const AICoach: React.FC = () => (
  <ScrollView style={styles.container} contentContainerStyle={styles.content}>
    <Text style={styles.title}>AI Fitness Coach</Text>
    <Text style={styles.subtitle}>Chat with your AI coach. (Integration coming soon)</Text>
    <Text style={styles.prompt}>Suggested prompts:</Text>
    <Text style={styles.promptItem}>• What should I eat today?</Text>
    <Text style={styles.promptItem}>• Suggest a fat loss workout</Text>
    <Text style={styles.promptItem}>• How many calories should I eat?</Text>
    <Text style={styles.promptItem}>• Give me a high protein meal plan</Text>
  </ScrollView>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 120,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  prompt: {
    ...typography.h3,
    color: colors.accent,
    marginBottom: spacing.xs,
  },
  promptItem: {
    ...typography.body,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
});

export default AICoach;
