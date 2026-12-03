import type { Metadata } from "next";
import { PeopleView } from "@/features/PeopleView";

export const metadata: Metadata = { title: "People" };
// The screen waits for the in-memory session, so it can't be an instant shell.
export const instant = false;

export default function Page() {
  return <PeopleView />;
}
