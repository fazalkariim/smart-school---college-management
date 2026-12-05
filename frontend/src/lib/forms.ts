import { useCallback, useState } from "react";

// Forms ke chhote helpers. Rules backend ke DTOs se milte hain; asli faisla backend hi karta hai.

export type Errors<K extends string> = Partial<Record<K, string>>;

// Backend UTC date se "aaj" nikalta hai, is liye max date bhi UTC se.
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

// Field me kuch likhte hi uski purani galti hat jati hai; agla submit sab dobara check karta hai.
export function useFieldErrors<K extends string>() {
  const [errors, setErrors] = useState<Errors<K>>({});
  const edit = useCallback(<V,>(key: K, set: (value: V) => void, value: V) => {
    set(value);
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }, []);
  return { errors, setErrors, edit };
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Rent: 0 se upar, zyada se zyada 2 decimal (backend: numeric(12,2)).
export const MONEY_PATTERN = /^\d{1,9}(\.\d{1,2})?$/;
// Backend ka slug rule: lowercase letters, numbers, beech me hyphen.
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

// Temporary password: aise characters nahi jo parhne me confuse karein (0/O, 1/l/I).
export function generatePassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (n) => alphabet[n % alphabet.length]).join("");
}
