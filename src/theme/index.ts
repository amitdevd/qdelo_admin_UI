import { Platform } from 'react-native';

/**
 * AD_UI palette: fresh emerald (food · grocery · pharmacy · parcel delivery)
 * with a deep green-ink sidebar and a warm amber accent for highlights.
 */
export const colors = {
  brand: '#0F9B74',
  brandDeep: '#0A6E53',
  brandBright: '#2DD4A0',
  brandSoft: '#E3F6EF',
  brandTint: '#F2FBF7',
  plum: '#0B3D2E',
  accent: '#F59E0B',
  accentSoft: '#FEF3DC',

  ink: '#0C1412',
  ink2: '#111C19',
  ink3: '#1A2824',
  inkLine: '#24352F',

  bg: '#F4F7F6',
  surface: '#FFFFFF',
  surfaceAlt: '#F8FBFA',
  border: '#E2EAE7',
  borderStrong: '#CBD8D3',

  text: '#0F1A17',
  textMuted: '#5F6F6A',
  textSubtle: '#93A39E',
  textOnDark: '#ECF5F2',
  textOnDarkMuted: '#8FA6A0',

  success: '#16A34A',
  successSoft: '#E7F6EC',
  danger: '#DC2626',
  dangerSoft: '#FDECEC',
  warning: '#D97706',
  warningSoft: '#FEF3E2',
  info: '#2563EB',
  infoSoft: '#E8EFFE',

  overlay: 'rgba(12, 20, 18, 0.55)',
};

export const gradients = {
  brand: ['#2DD4A0', '#0F9B74', '#0A6E53'] as const,
  brandSoft: ['#F2FBF7', '#E3F6EF'] as const,
  ink: ['#15231F', '#0C1412'] as const,
  sidebar: ['#11201B', '#0D1714', '#0C1412'] as const,
  hero: ['#0F9B74', '#0B5A45', '#0C1412'] as const,
  glow: ['rgba(15,155,116,0.35)', 'rgba(15,155,116,0)'] as const,
  accent: ['#FBBF24', '#F59E0B', '#D97706'] as const,
  success: ['#22C55E', '#15803D'] as const,
  danger: ['#F87171', '#B91C1C'] as const,
};

export const radius = { xs: 6, sm: 8, md: 12, lg: 16, xl: 22, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const font = {
  family: Platform.select({
    web: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    default: undefined,
  }),
  h1: 26,
  h2: 20,
  h3: 16,
  body: 14,
  small: 12,
  tiny: 11,
};

export const shadow = {
  card: Platform.select({
    web: { boxShadow: '0 1px 2px rgba(15,26,23,0.04), 0 8px 24px rgba(15,26,23,0.06)' } as object,
    default: {
      shadowColor: '#0F1A17',
      shadowOpacity: 0.08,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
  }),
  glow: Platform.select({
    web: { boxShadow: '0 8px 24px rgba(15,155,116,0.32)' } as object,
    default: {
      shadowColor: '#0F9B74',
      shadowOpacity: 0.32,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6,
    },
  }),
};
