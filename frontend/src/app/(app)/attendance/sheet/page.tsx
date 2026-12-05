import type { Metadata } from "next";
import { Suspense } from "react";
import { AttendanceSheetView } from "@/features/AttendanceSheetView";

export const metadata: Metadata = { title: "Take attendance" };
// The screen waits for the in-memory session, so it can't be an instant shell.
export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AttendanceSheetView />
    </Suspense>
  );
}
