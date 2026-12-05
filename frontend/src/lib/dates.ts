// Schools abhi Pakistan me hain. Backend bhi "aaj" isi timezone se nikalta hai, is liye yahan bhi wohi,
// chahe browser kisi aur timezone me ho. Dates hamesha 'YYYY-MM-DD' text hoti hain.
const SCHOOL_TIME_ZONE = "Asia/Karachi";
const DAY_MS = 24 * 60 * 60 * 1000;

const utc = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

export function todayInSchool(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SCHOOL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(date: string, days: number): string {
  return new Date(utc(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function monthStart(date: string): string {
  return `${date.slice(0, 8)}01`;
}

export function isDateString(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return new Date(utc(value)).toISOString().slice(0, 10) === value;
}

// Ek se doosri date tak (dono shamil) har din ki list
export function eachDay(from: string, to: string): string[] {
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return days;
}

export function formatDay(date: string, style: "long" | "short" = "long"): string {
  return new Date(utc(date)).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(style === "long" ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}

export function dayOfMonth(date: string): number {
  return Number(date.slice(8, 10));
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: SCHOOL_TIME_ZONE,
  });
}
