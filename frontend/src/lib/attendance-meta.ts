import type { Tone } from "@/components/ui/Badge";
import { todayInSchool } from "./dates";
import type { AttendanceStatus, SectionDayState } from "./types";

export const ATTENDANCE_STATUSES: AttendanceStatus[] = ["PRESENT", "ABSENT", "LATE", "LEAVE"];

// Tailwind ko poori class strings chahiye hoti hain, is liye har status ke rang yahan likhe hain.
// Rang sirf madad hai: label aur letter hamesha likhe hote hain.
export const ATTENDANCE: Record<
  AttendanceStatus,
  { label: string; mark: string; tone: Tone; picked: string; cell: string }
> = {
  PRESENT: {
    label: "Present",
    mark: "P",
    tone: "good",
    picked: "peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white",
    cell: "border-brand bg-brand text-white",
  },
  ABSENT: {
    label: "Absent",
    mark: "A",
    tone: "bad",
    picked: "peer-checked:border-margin peer-checked:bg-margin peer-checked:text-white",
    cell: "border-margin bg-margin text-white",
  },
  LATE: {
    label: "Late",
    mark: "L",
    tone: "warn",
    picked: "peer-checked:border-pencil-deep peer-checked:bg-pencil-deep peer-checked:text-white",
    cell: "border-pencil-deep bg-pencil-deep text-white",
  },
  LEAVE: {
    label: "Leave",
    mark: "Lv",
    tone: "neutral",
    picked: "peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white",
    cell: "border-ink bg-ink text-white",
  },
};

export const DAY_STATE: Record<SectionDayState, { label: string; tone: Tone; action: string }> = {
  NO_STUDENTS: { label: "No students", tone: "neutral", action: "Open" },
  NOT_MARKED: { label: "Not taken", tone: "warn", action: "Take attendance" },
  PARTIAL: { label: "Partly taken", tone: "warn", action: "Continue" },
  COMPLETE: { label: "Done", tone: "good", action: "Review" },
};

// Kam hazri par rang madad karta hai, number hamesha likha hota hai.
// Chand dinon ke hisaab par laal nahi karte (2 din me 1 absent = 50% daraata hai magar matlab nahi rakhta).
export const LOW_ATTENDANCE = 75;
const MIN_DAYS_TO_FLAG = 5;

export function isLowAttendance(percentage: number | null, daysMarked: number): boolean {
  return percentage !== null && daysMarked >= MIN_DAYS_TO_FLAG && percentage < LOW_ATTENDANCE;
}

export function formatPercent(value: number | null): string {
  if (value === null) return "–";
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}

// Sheet ka address. Aaj ki date URL me nahi likhte.
export function sheetHref(sectionId: string, date: string): string {
  const query = new URLSearchParams({ section: sectionId });
  if (date !== todayInSchool()) query.set("date", date);
  return `/attendance/sheet?${query.toString()}`;
}
