import { colors, ThemeColors } from './colors';
import { typography } from './typography';
import { spacing } from './spacing';
import { radius } from './radius';
import { shadows } from './shadows';
import { animation } from './animation';
import { componentTokens } from './components';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Theme {
  colors: ThemeColors;
  typography: typeof typography;
  spacing: typeof spacing;
  radius: typeof radius;
  shadows: typeof shadows;
  animation: typeof animation;
  components: typeof componentTokens;
  isDark: boolean;
}

export const createTheme = (mode: 'light' | 'dark'): Theme => ({
  colors: mode === 'dark' ? colors.dark : colors.light,
  typography,
  spacing,
  radius,
  shadows,
  animation,
  components: componentTokens,
  isDark: mode === 'dark',
});

export { colors, typography, spacing, radius, shadows, animation, componentTokens };
export type { ThemeColors };
