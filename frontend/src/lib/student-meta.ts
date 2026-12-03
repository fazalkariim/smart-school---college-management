import type { Tone } from "@/components/ui/Badge";
import type { StudentStatus } from "./types";

export const STUDENT_STATUS: Record<StudentStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Active", tone: "good" },
  LEFT: { label: "Left", tone: "warn" },
  GRADUATED: { label: "Graduated", tone: "neutral" },
};

export function placement(className: string | null, sectionName: string | null): string {
  if (!className) return "Not placed in a class";
  return sectionName ? `${className}, section ${sectionName}` : className;
}
