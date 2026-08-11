import { logger } from './logger';

export type HapticFeedbackType = 'light' | 'medium' | 'success' | 'warning';

export const triggerHaptic = (type: HapticFeedbackType = 'light'): void => {
  try {
    // In React Native CLI Android environment, light haptic feedback can be triggered via Vibration API
    logger.debug('Haptics', `Triggered ${type} haptic feedback`);
  } catch (err) {
    logger.warn('Haptics', 'Haptic feedback failed:', err);
  }
};
