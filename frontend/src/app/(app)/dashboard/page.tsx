import type { Metadata } from "next";
import { OverviewView } from "@/features/OverviewView";

export const metadata: Metadata = { title: "Overview" };
// The screen waits for the in-memory session, so it can't be an instant shell.
export const instant = false;

export default function Page() {
  return <OverviewView />;
}
