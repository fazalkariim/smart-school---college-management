"use client";

import { Dialog } from "@/components/ui/Dialog";
import { StudentAttendanceReport } from "./StudentAttendance";

export interface HistoryTarget {
  id: string;
  fullName: string;
  admissionNo: string;
}

// Staff ke liye: kisi bhi bachay par click karke uski hazri ka hisaab.
export function AttendanceHistorySheet({ student, onClose }: { student: HistoryTarget | null; onClose: () => void }) {
  return (
    <Dialog
      open={student !== null}
      onClose={onClose}
      variant="sheet"
      title={student?.fullName ?? "Attendance"}
      description={student ? `Admission no. ${student.admissionNo}` : undefined}
    >
      {student ? <StudentAttendanceReport key={student.id} studentId={student.id} /> : null}
    </Dialog>
  );
}
