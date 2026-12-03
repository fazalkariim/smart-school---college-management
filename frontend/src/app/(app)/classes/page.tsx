import type { Metadata } from "next";
import { ClassesView } from "@/features/ClassesView";

export const metadata: Metadata = { title: "Classes" };
// The screen waits for the in-memory session, so it can't be an instant shell.
export const instant = false;

export default function Page() {
  return <ClassesView />;
}
