import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

export const ANIM_TIMING = {
  micro: 150,
  normal: 250,
  large: 350,
};

let isReduceMotionActive = false;

AccessibilityInfo.isReduceMotionEnabled()
  .then((enabled) => {
    isReduceMotionActive = enabled;
  })
  .catch(() => {
    isReduceMotionActive = false;
  });

AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
  isReduceMotionActive = enabled;
});

export const useReduceMotion = (): boolean => {
  const [reduceMotion, setReduceMotion] = useState(isReduceMotionActive);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  return reduceMotion;
};

export const fadeIn = (
  animValue: Animated.Value,
  duration = ANIM_TIMING.normal,
  delay = 0,
  callback?: () => void
): Animated.CompositeAnimation => {
  const effectiveDuration = isReduceMotionActive ? 50 : duration;
  return Animated.timing(animValue, {
    toValue: 1,
    duration: effectiveDuration,
    delay: isReduceMotionActive ? 0 : delay,
    easing: Easing.out(Easing.ease),
    useNativeDriver: true,
  });
};

export const fadeOut = (
  animValue: Animated.Value,
  duration = ANIM_TIMING.normal,
  callback?: () => void
): Animated.CompositeAnimation => {
  const effectiveDuration = isReduceMotionActive ? 50 : duration;
  return Animated.timing(animValue, {
    toValue: 0,
    duration: effectiveDuration,
    easing: Easing.in(Easing.ease),
    useNativeDriver: true,
  });
};

export const slideUp = (
  animValue: Animated.Value,
  fromY = 24,
  duration = ANIM_TIMING.normal,
  delay = 0
): Animated.CompositeAnimation => {
  const effectiveDuration = isReduceMotionActive ? 50 : duration;
  animValue.setValue(isReduceMotionActive ? 0 : fromY);
  return Animated.timing(animValue, {
    toValue: 0,
    duration: effectiveDuration,
    delay: isReduceMotionActive ? 0 : delay,
    easing: Easing.out(Easing.back(0.5)),
    useNativeDriver: true,
  });
};

export const scalePress = (
  animValue: Animated.Value,
  toScale = 0.96,
  duration = ANIM_TIMING.micro
): Animated.CompositeAnimation => {
  return Animated.timing(animValue, {
    toValue: isReduceMotionActive ? 1 : toScale,
    duration: isReduceMotionActive ? 30 : duration,
    easing: Easing.out(Easing.ease),
    useNativeDriver: true,
  });
};

export const scaleRelease = (
  animValue: Animated.Value,
  duration = ANIM_TIMING.micro
): Animated.CompositeAnimation => {
  return Animated.timing(animValue, {
    toValue: 1,
    duration: isReduceMotionActive ? 30 : duration,
    easing: Easing.out(Easing.ease),
    useNativeDriver: true,
  });
};
