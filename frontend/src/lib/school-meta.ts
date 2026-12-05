import type { Tone } from "@/components/ui/Badge";
import type { SchoolStatus } from "./types";

// School ki teen halat. Yahan alag file me hai taake list aur manage sheet dono bina circular import ke use karein.
export const SCHOOL_STATUS: Record<SchoolStatus, { label: string; tone: Tone; blurb: string }> = {
  active: { label: "Active", tone: "good", blurb: "Staff and parents can sign in." },
  inactive: { label: "Inactive", tone: "neutral", blurb: "Nobody from this school can sign in. Its records are kept." },
  suspended: {
    label: "Suspended",
    tone: "bad",
    blurb: "Nobody from this school can sign in until you reactivate it. Its records are kept.",
  },
};
