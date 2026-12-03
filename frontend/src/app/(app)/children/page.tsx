import type { Metadata } from "next";
import { ChildrenView } from "@/features/ChildrenView";

export const metadata: Metadata = { title: "My children" };
// The screen waits for the in-memory session, so it can't be an instant shell.
export const instant = false;

export default function Page() {
  return <ChildrenView />;
}
