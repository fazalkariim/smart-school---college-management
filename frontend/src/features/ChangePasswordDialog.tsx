"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { FormError } from "@/components/ui/FormError";
import { hasErrors, useFieldErrors } from "@/lib/forms";
import type { Errors } from "@/lib/forms";
import { useChangePassword } from "@/lib/mutations";

type Keys = "current" | "next" | "confirm";

function ChangePasswordForm({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLFormElement>(null);
  const change = useChangePassword();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const { errors, setErrors, edit } = useFieldErrors<Keys>();

  if (change.isSuccess) {
    return (
      <div className="space-y-4">
        <p role="status">Your password is changed. You stay signed in here. On other devices you’ll sign in again with the new password.</p>
        <div className="flex justify-end">
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    );
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Errors<Keys> = {};
    if (!current) found.current = "Enter your current password.";
    if (next.length < 8) found.next = "Use at least 8 characters.";
    else if (next.length > 128) found.next = "Use 128 characters or fewer.";
    else if (next === current) found.next = "Choose a password different from the current one.";
    if (confirm !== next) found.confirm = "The two passwords don’t match.";
    setErrors(found);
    if (hasErrors(found)) {
      requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    change.mutate({ currentPassword: current, newPassword: next });
  }

  return (
    <form ref={ref} onSubmit={submit} noValidate className="space-y-4">
      <Field
        label="Current password"
        type="password"
        value={current}
        onChange={(e) => edit("current", setCurrent, e.target.value)}
        error={errors.current}
        autoComplete="current-password"
      />
      <Field
        label="New password"
        type="password"
        value={next}
        onChange={(e) => edit("next", setNext, e.target.value)}
        error={errors.next}
        hint="At least 8 characters."
        autoComplete="new-password"
      />
      <Field
        label="Type the new password again"
        type="password"
        value={confirm}
        onChange={(e) => edit("confirm", setConfirm, e.target.value)}
        error={errors.confirm}
        autoComplete="new-password"
      />
      <FormError error={change.error} />
      <div className="flex flex-wrap justify-end gap-3 pt-1">
        <Button type="button" variant="secondary" onClick={onClose} disabled={change.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={change.isPending}>
          Change password
        </Button>
      </div>
    </form>
  );
}

export function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Change your password">
      <ChangePasswordForm onClose={onClose} />
    </Dialog>
  );
}
