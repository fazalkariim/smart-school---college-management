import type { Metadata } from "next";
import { SchoolsView } from "@/features/SchoolsView";

export const metadata: Metadata = { title: "Schools" };
// The screen waits for the in-memory session, so it can't be an instant shell.
export const instant = false;

export default function Page() {
  return <SchoolsView />;
}
