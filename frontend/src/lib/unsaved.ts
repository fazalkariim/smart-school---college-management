"use client";

import { useEffect } from "react";

// Kisi screen par likha hua kaam abhi save nahi hua (jaise attendance sheet). Sidebar ke links aur
// browser reload/close dono is se pooch lete hain.
let unsaved = false;

export const UNSAVED_PROMPT = "You have attendance that is not saved yet. Leave this page and lose it?";

export function confirmLeaveIfUnsaved(): boolean {
  return !unsaved || window.confirm(UNSAVED_PROMPT);
}

export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    unsaved = dirty;
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      unsaved = false;
    };
  }, [dirty]);
}
