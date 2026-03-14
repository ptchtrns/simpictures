export default function throttle<Args extends unknown[]>(
  fn: (...args: Args) => void,
  delay: number,
) {
  let lastCall = 0;
  return (...args: Args) => {
    const now = Date.now();
    if (now - lastCall >= delay) {
      lastCall = now;
      fn(...args);
    }
  };
}
