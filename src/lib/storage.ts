export const ADMIN_TOKEN_KEY = 'AEGIS_ADMIN_TOKEN';
export const ALIAS_DRAFTS_KEY = 'AEGIS_ALIAS_DRAFTS';

export function getStoredString(key: string): string {
  try {
    const value = window.localStorage.getItem(key);
    return value ?? '';
  } catch (_error) {
    return '';
  }
}

export function setStoredString(key: string, value: string): void {
  try {
    if (value.length === 0) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(key, value);
  } catch (_error) {
    // no-op for restricted browsers
  }
}

export function getStoredJson<T>(key: string, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key);
    if (!value) {
      return fallback;
    }

    return JSON.parse(value) as T;
  } catch (_error) {
    return fallback;
  }
}

export function setStoredJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (_error) {
    // no-op for restricted browsers
  }
}
