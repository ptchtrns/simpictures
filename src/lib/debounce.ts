// utils/debounce.ts
export const debounce = <T extends (...args: Parameters<T>[]) => void>(
  func: T,
  delay: number,
  immediate: boolean = false,
): ((...args: Parameters<T>) => void) => {
  let timeoutId: NodeJS.Timeout | undefined;

  return (...args: Parameters<T>) => {
    const later = () => {
      timeoutId = undefined;
      if (!immediate) {
        func(...args);
      }
    };

    const callNow = immediate && !timeoutId;

    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(later, delay);

    if (callNow) {
      func(...args);
    }
  };
};
