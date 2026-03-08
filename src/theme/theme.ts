// Centralized theme file for premium dark design system
export const colors = {
  background: '#181A20', // deep charcoal
  card: '#23262F', // slightly lighter charcoal
  accent: '#00FFB0', // electric green (change to blue if preferred)
  textPrimary: '#FFFFFF',
  textSecondary: '#B0B3C7',
  border: '#2A2D3A',
  error: '#FF4C4C',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

export const typography = {
  h1: { fontSize: 32, fontWeight: 'bold', color: colors.textPrimary },
  h2: { fontSize: 24, fontWeight: 'bold', color: colors.textPrimary },
  h3: { fontSize: 20, fontWeight: '600', color: colors.textPrimary },
  body: { fontSize: 16, color: colors.textSecondary },
  stat: { fontSize: 36, fontWeight: 'bold', color: colors.textPrimary },
};

export const borderRadius = {
  sm: 8,
  md: 16,
  lg: 24,
  pill: 999,
};

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
};

export default {
  colors,
  spacing,
  typography,
  borderRadius,
  shadow,
};
