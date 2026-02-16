import { Dispatch, SetStateAction, useCallback, useState } from 'react';

export function useLocalStorageState<T>(
  key: string,
  initialValue: T
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) {
        return initialValue;
      }
      return JSON.parse(raw) as T;
    } catch (_error) {
      return initialValue;
    }
  });

  const setValue: Dispatch<SetStateAction<T>> = useCallback(
    (value) => {
      setState((previous) => {
        const nextValue = value instanceof Function ? value(previous) : value;
        try {
          window.localStorage.setItem(key, JSON.stringify(nextValue));
        } catch (_error) {
          // no-op for restricted browsers
        }
        return nextValue;
      });
    },
    [key]
  );

  return [state, setValue];
}
