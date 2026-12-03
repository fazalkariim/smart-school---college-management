// Forms ke chhote helpers. Rules backend ke DTOs se milte hain; asli faisla backend hi karta hai.

export type Errors<K extends string> = Partial<Record<K, string>>;

// Backend UTC date se "aaj" nikalta hai, is liye max date bhi UTC se.
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

// Temporary password: aise characters nahi jo parhne me confuse karein (0/O, 1/l/I).
export function generatePassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (n) => alphabet[n % alphabet.length]).join("");
}
