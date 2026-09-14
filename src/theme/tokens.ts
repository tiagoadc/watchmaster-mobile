export const brand = {
  name: 'WATCH MASTER',
  established: 'EST. 2026',
  motto: 'PRECISION. TIME. EXCELLENCE.',
  tagline: 'MAIS QUE RELÓGIOS, HISTÓRIAS DE TEMPO',
} as const;

export const colors = {
  primary: '#0D2818',
  primaryDark: '#071A10',
  primaryLight: '#173D27',
  gold: '#A88B4A',
  goldLight: '#C5A967',
  goldDark: '#80672F',
  ivory: '#E8DCC4',
  ivoryLight: '#F5F0E7',
  black: '#121212',
  darkSurface: '#1A1A18',
  darkSurface2: '#22221F',
  borderDark: 'rgba(168,139,74,0.25)',
  borderLight: 'rgba(13,40,24,0.15)',

  bg: '#F5F0E7',
  surface: '#F5F0E7',
  card: '#E8DCC4',
  text: '#121212',
  textMuted: '#5C584E',
  textOnBrand: '#E8DCC4',
  placeholder: '#8A8478',
  danger: '#8B3A32',
  overlay: 'rgba(7,26,16,0.55)',
} as const;

export const radii = {
  sm: 4,
  md: 6,
  lg: 8,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const motion = {
  fast: 160,
  base: 220,
  slow: 300,
} as const;

export const shadows = {
  card: {
    shadowColor: '#0D2818',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  raised: {
    shadowColor: '#0D2818',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
} as const;

export const chartPalette = [
  '#0D2818',
  '#A88B4A',
  '#173D27',
  '#C5A967',
  '#80672F',
  '#5C584E',
  '#E8DCC4',
  '#121212',
] as const;
