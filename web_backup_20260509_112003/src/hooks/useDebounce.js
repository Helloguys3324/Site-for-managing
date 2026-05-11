import { useState, useEffect } from "react";

/**
 * useDebounce — debounces a value by `delay` milliseconds.
 * @param {any} value
 * @param {number} delay — ms, default 300
 * @returns debounced value
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

export default useDebounce;
