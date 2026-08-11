import { Dimensions, PixelRatio, useWindowDimensions } from 'react-native';

const { width: WINDOW_WIDTH, height: WINDOW_HEIGHT } = Dimensions.get('window');

// Guideline sizes based on standard mobile screen (iPhone X / Modern Android ~ 375 x 812)
const GUIDELINE_BASE_WIDTH = 375;
const GUIDELINE_BASE_HEIGHT = 812;

export const isSmallDevice = WINDOW_WIDTH < 360;
export const isNormalDevice = WINDOW_WIDTH >= 360 && WINDOW_WIDTH < 430;
export const isLargeDevice = WINDOW_WIDTH >= 430 && WINDOW_WIDTH < 600;
export const isTablet = WINDOW_WIDTH >= 600;

export const scale = (size: number): number => {
  return Math.round((WINDOW_WIDTH / GUIDELINE_BASE_WIDTH) * size);
};

export const verticalScale = (size: number): number => {
  return Math.round((WINDOW_HEIGHT / GUIDELINE_BASE_HEIGHT) * size);
};

export const moderateScale = (size: number, factor = 0.5): number => {
  return Math.round(size + (scale(size) - size) * factor);
};

export const responsiveFontSize = (size: number): number => {
  const newSize = scale(size);
  // Cap scaling between 85% minimum and 130% maximum for extreme device accessibility
  const minSize = Math.round(size * 0.85);
  const maxSize = Math.round(size * 1.3);
  const clamped = Math.max(minSize, Math.min(newSize, maxSize));
  return Math.round(PixelRatio.roundToNearestPixel(clamped));
};

export const widthPercentage = (percent: number): number => {
  return Math.round((WINDOW_WIDTH * percent) / 100);
};

export const heightPercentage = (percent: number): number => {
  return Math.round((WINDOW_HEIGHT * percent) / 100);
};

export const useResponsive = () => {
  const { width, height } = useWindowDimensions();

  return {
    width,
    height,
    isSmallDevice: width < 360,
    isNormalDevice: width >= 360 && width < 430,
    isLargeDevice: width >= 430 && width < 600,
    isTablet: width >= 600,
    scale: (size: number) => Math.round((width / GUIDELINE_BASE_WIDTH) * size),
    verticalScale: (size: number) => Math.round((height / GUIDELINE_BASE_HEIGHT) * size),
    moderateScale: (size: number, factor = 0.5) => Math.round(size + ((width / GUIDELINE_BASE_WIDTH) * size - size) * factor),
    responsiveFontSize: (size: number) => {
      const newSize = (width / GUIDELINE_BASE_WIDTH) * size;
      const minSize = size * 0.85;
      const maxSize = size * 1.3;
      return Math.round(PixelRatio.roundToNearestPixel(Math.max(minSize, Math.min(newSize, maxSize))));
    },
    wp: (percent: number) => Math.round((width * percent) / 100),
    hp: (percent: number) => Math.round((height * percent) / 100),
  };
};
