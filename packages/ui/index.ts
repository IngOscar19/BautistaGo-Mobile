export const Colors = {
  primary: "#C81D25", // Rojo Carnitas Bautista
  primaryDark: "#991B1B",
  primaryLight: "#FEE2E2",
  blue: "#1D4ED8",
  blueLight: "#EFF6FF",
  gold: "#D97706",
  goldLight: "#FEF3C7",
  emerald: "#059669",
  emeraldLight: "#D1FAE5",
  background: "#F8FAFC",
  card: "#FFFFFF",
  text: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#94A3B8",
  border: "#E2E8F0",
  borderLight: "#F1F5F9",
};

export function formatMoney(amount: number): string {
  return `$${amount.toFixed(2)} MXN`;
}

export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    const kg = grams / 1000;
    return `${Number(kg.toFixed(2))} kg (${grams.toLocaleString("es-MX")} g)`;
  }
  return `${grams} g`;
}

export const colors = {
  primary: '#005dac',
  onPrimary: '#ffffff',
  primaryContainer: '#1976d2',
  onPrimaryContainer: '#fffdff',
  primaryFixed: '#d4e3ff',
  primaryFixedDim: '#a5c8ff',
  onPrimaryFixed: '#001c3a',
  onPrimaryFixedVariant: '#004786',

  secondary: '#b7131a',
  onSecondary: '#ffffff',
  secondaryContainer: '#db322f',
  onSecondaryContainer: '#fffbff',
  secondaryFixed: '#ffdad6',
  secondaryFixedDim: '#ffb4ac',
  onSecondaryFixed: '#410002',
  onSecondaryFixedVariant: '#93000d',

  tertiary: '#765800',
  onTertiary: '#ffffff',
  tertiaryContainer: '#956f00',
  onTertiaryContainer: '#fffdff',
  tertiaryFixed: '#ffdf9e',
  tertiaryFixedDim: '#fabd00',
  onTertiaryFixed: '#261a00',
  onTertiaryFixedVariant: '#5b4300',

  surface: '#fcf9f8',
  surfaceDim: '#dcd9d9',
  surfaceBright: '#fcf9f8',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f6f3f2',
  surfaceContainer: '#f0eded',
  surfaceContainerHigh: '#eae7e7',
  surfaceContainerHighest: '#e5e2e1',
  surfaceVariant: '#e5e2e1',

  onSurface: '#1b1c1c',
  onSurfaceVariant: '#414752',
  inverseSurface: '#303030',
  inverseOnSurface: '#f3f0ef',

  outline: '#717783',
  outlineVariant: '#c1c6d4',

  error: '#ba1a1a',
  onError: '#ffffff',
  errorContainer: '#ffdad6',
  onErrorContainer: '#93000a',

  emerald: '#10b981',
  emeraldDark: '#047857',
  emeraldLight: '#ecfdf5',
} as const;

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 8,
  },
} as const;

export function getInitials(fullName?: string | null, fallback = 'BG'): string {
  if (!fullName) return fallback;
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
