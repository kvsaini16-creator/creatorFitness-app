import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/theme';

type Props = {
  icon: string;
  onPress: () => void;
  style?: ViewStyle;
};

const FloatingActionButton: React.FC<Props> = ({ icon, onPress, style }) => (
  <TouchableOpacity style={[styles.fab, style]} onPress={onPress} activeOpacity={0.85}>
    <Ionicons name={icon as any} size={32} color={colors.background} />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    backgroundColor: colors.accent,
    borderRadius: 32,
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
});

export default FloatingActionButton;
