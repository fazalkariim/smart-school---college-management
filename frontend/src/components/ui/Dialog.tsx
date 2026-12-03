"use client";

import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { Button } from "./Button";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  // "sheet" ek record kholne ke liye (side panel), "modal" chhote form ya sawal ke liye.
  variant?: "modal" | "sheet";
  children: ReactNode;
}

const FRAME = {
  modal:
    "modal-panel m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-1.5rem))] overflow-hidden rounded-lg bg-sheet text-ink shadow-xl ring-1 ring-rule",
  sheet: "sheet-panel my-0 ml-auto mr-0 h-dvh max-h-none w-[min(38rem,100vw)] overflow-hidden bg-sheet text-ink shadow-xl ring-1 ring-rule",
};

// Browser ka apna <dialog> use hota hai: focus andar band rehta hai, Escape se band hota hai,
// aur band hone par focus us button par wapas jata hai jis ne kholi thi.
export function Dialog({ open, onClose, title, description, variant = "modal", children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressStartedOnBackdrop = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={(e) => {
        // React passes a nested dialog's close event up to this one. Only react to our own.
        if (e.target === e.currentTarget && open) onClose();
      }}
      onMouseDown={(e) => {
        pressStartedOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        // Text select karte hue mouse bahar chhoot jaye to dialog band na ho.
        if (e.target === e.currentTarget && pressStartedOnBackdrop.current) onClose();
      }}
      className={`p-0 ${FRAME[variant]}`}
    >
      {open ? (
        <div className="flex h-full max-h-[inherit] min-h-0 flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <h2 id={titleId} className="font-display text-xl font-semibold leading-snug">
                {title}
              </h2>
              {description ? (
                <p id={descriptionId} className="mt-0.5 text-sm text-muted">
                  {description}
                </p>
              ) : null}
            </div>
            <Button variant="quiet" onClick={onClose} className="-mr-2 shrink-0">
              Close
            </Button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
