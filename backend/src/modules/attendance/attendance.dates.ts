// Sab schools abhi Pakistan me hain, is liye "aaj" ki date wahin ke hisaab se (server UTC par ho tab bhi).
const SCHOOL_TIME_ZONE = 'Asia/Karachi';

const DAY_MS = 24 * 60 * 60 * 1000;
const toUtc = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

// 'YYYY-MM-DD'
export function todayInSchool(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SCHOOL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function addDays(date: string, days: number): string {
  return new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10);
}

// Dono dates shamil: 1 Dec se 1 Dec = 0
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}
