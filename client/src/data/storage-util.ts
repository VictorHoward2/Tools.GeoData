import { ELocalStorageKey } from "./constant";

export const saveToLocal = (key: ELocalStorageKey, value: unknown) => {
  localStorage.setItem(key, String(value));
};

export const loadFromLocal = <T>(
  key: ELocalStorageKey,
  parse = false,
  validator: (value: unknown) => boolean = () => true
): T | null => {
  const item = localStorage.getItem(key);
  if (item == null) {
    return null;
  }
  try {
    if (parse) {
      const data = JSON.parse(item);
      if (validator(data)) {
        return data as T;
      } else {
        return null;
      }
    } else {
      if (validator(item)) {
        return item as T;
      } else {
        return null;
      }
    }
  } catch (error) {
    return null;
  }
};

export const removeFromLocal = (key: ELocalStorageKey) => {
  const item = localStorage.getItem(key);
  if (item != null) {
    localStorage.removeItem(key);
  }
};
