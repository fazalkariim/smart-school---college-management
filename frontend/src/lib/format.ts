const numberFormat = new Intl.NumberFormat("en-PK");

export function formatNumber(n: number): string {
  return numberFormat.format(n);
}

export function formatMoney(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "Rs 0";
  return `Rs ${numberFormat.format(n)}`;
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}
