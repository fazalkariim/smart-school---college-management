import type { Metadata } from "next";
import { Suspense } from "react";
import { AttendanceView } from "@/features/AttendanceView";

export const metadata: Metadata = { title: "Attendance" };
// The screen waits for the in-memory session, so it can't be an instant shell.
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AttendanceView />
    </Suspense>
  );
}
