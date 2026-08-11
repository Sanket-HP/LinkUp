import { radius } from './radius';
import { spacing } from './spacing';

export const componentTokens = {
  button: {
    height: {
      sm: 36,
      md: 48,
      lg: 56,
    },
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  card: {
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
  },
  input: {
    height: 48,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
  },
  badge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
    borderRadius: radius.xs,
  },
  avatar: {
    size: {
      sm: 32,
      md: 44,
      lg: 64,
      xl: 96,
    },
  },
};
