"use client";

import type { ReactNode } from "react";
import { FormError } from "./FormError";
import { Button } from "./Button";
import { Dialog } from "./Dialog";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  error?: unknown;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ open, title, children, confirmLabel, danger, busy, error, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Dialog open={open} onClose={onCancel} title={title}>
      <div className="space-y-4">
        <div className="text-ink">{children}</div>
        <FormError error={error} />
        <div className="flex flex-wrap justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            loading={busy}
            className={danger ? "bg-margin hover:bg-margin/90 disabled:bg-margin/60" : ""}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
