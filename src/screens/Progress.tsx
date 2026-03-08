import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { colors, typography, spacing } from '../theme/theme';
import Card from '../components/Card';

const Progress: React.FC = () => (
  <ScrollView style={styles.container} contentContainerStyle={styles.content}>
    <Text style={styles.title}>Progress</Text>
    <Card>
      <Text style={styles.sectionTitle}>Weekly Calorie Chart</Text>
      <View style={styles.placeholder} />
    </Card>
    <Card>
      <Text style={styles.sectionTitle}>Weight Trend</Text>
      <View style={styles.placeholder} />
    </Card>
    <Card>
      <Text style={styles.sectionTitle}>Workout Consistency</Text>
      <View style={styles.placeholder} />
    </Card>
    <Card>
      <Text style={styles.sectionTitle}>Macro Distribution</Text>
      <View style={styles.placeholder} />
    </Card>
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
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  placeholder: {
    height: 120,
    backgroundColor: colors.card,
    borderRadius: 16,
    marginVertical: 8,
    opacity: 0.3,
  },
});

export default Progress;
