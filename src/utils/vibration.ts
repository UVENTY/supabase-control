export const vibrate = (duration: number | number[] = 200): boolean => {
  try {
    if (typeof window !== 'undefined' && window.navigator && 'vibrate' in window.navigator) {
      const result = window.navigator.vibrate(duration);
      return result;
    } else {
      return false;
    }
  } catch (error) {
    return false;
  }
};

export const isVibrationSupported = (): boolean => {
  return !!(window.navigator && window.navigator.vibrate);
}; 