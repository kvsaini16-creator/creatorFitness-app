import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, borderRadius } from '../theme/theme';

type Props = {
  protein: number;
  carbs: number;
  fats: number;
  total: number;
};

const MacroBar: React.FC<Props> = ({ protein, carbs, fats, total }) => {
  const proteinPct = (protein / total) * 100;
  const carbsPct = (carbs / total) * 100;
  const fatsPct = (fats / total) * 100;
  return (
    <View style={styles.container}>
      <View style={[styles.bar, { backgroundColor: '#00FFB0', width: `${proteinPct}%` }]} />
      <View style={[styles.bar, { backgroundColor: '#0099FF', width: `${carbsPct}%` }]} />
      <View style={[styles.bar, { backgroundColor: '#FFB300', width: `${fatsPct}%` }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: 12,
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
    backgroundColor: '#23262F',
    marginVertical: 8,
  },
  bar: {
    height: '100%',
  },
});

export default MacroBar;
