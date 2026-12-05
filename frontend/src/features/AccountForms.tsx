"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field } from "@/components/ui/Field";
import { FormError } from "@/components/ui/FormError";
import { EMAIL_PATTERN, generatePassword, hasErrors, useFieldErrors } from "@/lib/forms";
import type { Errors } from "@/lib/forms";
import { useCreateAccount, useResetPassword, useSetAccountActive, useUpdateAccount } from "@/lib/mutations";
import type { UserRow } from "@/lib/types";

export type AccountRole = "TEACHER" | "PARENT";

// Teacher / Parent rows aur Principal rows dono ko yahi screens chalate hain.
export type AccountSummary = Pick<UserRow, "id" | "email" | "fullName" | "isActive">;

export const ACCOUNT_LABEL: Record<AccountRole, { one: string; many: string }> = {
  TEACHER: { one: "teacher", many: "Teachers" },
  PARENT: { one: "parent", many: "Parents" },
};

export function validateName(name: string): string | undefined {
  const n = name.trim();
  if (n.length < 2) return "Enter the full name.";
  if (n.length > 150) return "Use 150 characters or fewer.";
  return undefined;
}

export function validateEmail(email: string): string | undefined {
  const e = email.trim();
  if (!EMAIL_PATTERN.test(e)) return "Enter a valid email address.";
  if (e.length > 255) return "Use 255 characters or fewer.";
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (password.length < 8) return "Use at least 8 characters.";
  if (password.length > 128) return "Use 128 characters or fewer.";
  return undefined;
}

export function focusFirstInvalid(form: HTMLFormElement | null) {
  requestAnimationFrame(() => form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}

export function PasswordField({
  label,
  value,
  onChange,
  error,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint: string;
}) {
  return (
    <div className="space-y-2">
      <Field
        label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={error}
        hint={hint}
        autoComplete="off"
        spellCheck={false}
        className="font-mono"
      />
      <Button type="button" variant="secondary" onClick={() => onChange(generatePassword())}>
        Generate a password
      </Button>
    </div>
  );
}

export function AddAccountForm({
  role,
  schoolCode,
  onDone,
  onCancel,
}: {
  role: AccountRole;
  schoolCode: string | null;
  onDone: (message: string) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const create = useCreateAccount();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { errors, setErrors, edit } = useFieldErrors<"fullName" | "email" | "password">();

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Errors<"fullName" | "email" | "password"> = {};
    const nameError = validateName(fullName);
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    if (nameError) found.fullName = nameError;
    if (emailError) found.email = emailError;
    if (passwordError) found.password = passwordError;
    setErrors(found);
    if (hasErrors(found)) return focusFirstInvalid(ref.current);

    create.mutate(
      { fullName: fullName.trim(), email: email.trim().toLowerCase(), password, role },
      {
        onSuccess: (u) =>
          onDone(
            `Added ${u.fullName}. They sign in with ${schoolCode ? `school code ${schoolCode}, ` : ""}${u.email} and the password you just set.`,
          ),
      },
    );
  }

  return (
    <form ref={ref} onSubmit={submit} noValidate className="space-y-4">
      <Field label="Full name" value={fullName} onChange={(e) => edit("fullName", setFullName, e.target.value)} error={errors.fullName} autoComplete="off" required />
      <Field
        label="Email"
        type="email"
        value={email}
        onChange={(e) => edit("email", setEmail, e.target.value)}
        error={errors.email}
        autoComplete="off"
        required
      />
      <PasswordField
        label="Password for their first sign-in"
        value={password}
        onChange={(v) => edit("password", setPassword, v)}
        error={errors.password}
        hint="Share it with them directly. They can change it after signing in."
      />
      <FormError error={create.error} />
      <div className="flex flex-wrap justify-end gap-3 pt-1">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={create.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={create.isPending}>
          Add {ACCOUNT_LABEL[role].one}
        </Button>
      </div>
    </form>
  );
}

export function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-rule py-5 first:border-t-0 first:pt-0">
      <h3 className="mb-3 font-display text-lg font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function DetailsPanel({ user, schoolId, onNotice }: { user: AccountSummary; schoolId?: string; onNotice: (m: string) => void }) {
  const ref = useRef<HTMLFormElement>(null);
  const update = useUpdateAccount(schoolId);
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const { errors, setErrors, edit } = useFieldErrors<"fullName" | "email">();
  const dirty = fullName.trim() !== user.fullName || email.trim().toLowerCase() !== user.email;

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Errors<"fullName" | "email"> = {};
    const nameError = validateName(fullName);
    const emailError = validateEmail(email);
    if (nameError) found.fullName = nameError;
    if (emailError) found.email = emailError;
    setErrors(found);
    if (hasErrors(found)) return focusFirstInvalid(ref.current);
    update.mutate(
      { id: user.id, body: { fullName: fullName.trim(), email: email.trim().toLowerCase() } },
      { onSuccess: (u) => onNotice(`Saved ${u.fullName}’s details.`) },
    );
  }

  return (
    <Panel title="Details">
      <form ref={ref} onSubmit={submit} noValidate className="space-y-4">
        <Field label="Full name" value={fullName} onChange={(e) => edit("fullName", setFullName, e.target.value)} error={errors.fullName} autoComplete="off" />
        <Field label="Email" type="email" value={email} onChange={(e) => edit("email", setEmail, e.target.value)} error={errors.email} autoComplete="off" />
        <FormError error={update.error} />
        <div aria-live="polite">
          {update.isSuccess && !dirty ? <p className="text-sm font-medium text-brand-deep">Saved.</p> : null}
        </div>
        <Button type="submit" variant="secondary" loading={update.isPending} disabled={!dirty}>
          Save details
        </Button>
      </form>
    </Panel>
  );
}

function PasswordPanel({ user, schoolId }: { user: AccountSummary; schoolId?: string }) {
  const reset = useResetPassword(schoolId);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();

  function submit(e: FormEvent) {
    e.preventDefault();
    const found = validatePassword(password);
    setError(found);
    if (found) return;
    reset.mutate({ id: user.id, newPassword: password });
  }

  return (
    <Panel title="Password">
      <form onSubmit={submit} noValidate className="space-y-4">
        <PasswordField
          label="New password"
          value={password}
          onChange={(v) => {
            reset.reset();
            setError(undefined);
            setPassword(v);
          }}
          error={error}
          hint="They’ll need this the next time they sign in."
        />
        <FormError error={reset.error} />
        <div aria-live="polite">
          {reset.isSuccess ? (
            <p className="text-sm font-medium text-brand-deep">Password changed. Share the new password with {user.fullName}.</p>
          ) : null}
        </div>
        <Button type="submit" variant="secondary" loading={reset.isPending} disabled={!password}>
          Reset password
        </Button>
      </form>
    </Panel>
  );
}

function AccessPanel({ user, schoolId, onNotice }: { user: AccountSummary; schoolId?: string; onNotice: (m: string) => void }) {
  const setActive = useSetAccountActive(schoolId);
  const [asking, setAsking] = useState(false);

  return (
    <Panel title="Access">
      <p className="mb-3 flex items-center gap-2">
        <Badge tone={user.isActive ? "good" : "warn"}>{user.isActive ? "Can sign in" : "Account off"}</Badge>
      </p>
      {user.isActive ? (
        <>
          <p className="mb-3 text-muted">Turn the account off when someone leaves. Their records stay, but they can’t sign in.</p>
          <Button
            variant="secondary"
            onClick={() => {
              setActive.reset();
              setAsking(true);
            }}
          >
            Turn account off
          </Button>
        </>
      ) : (
        <>
          <FormError error={setActive.error} />
          <Button
            variant="secondary"
            loading={setActive.isPending}
            onClick={() =>
              setActive.mutate({ id: user.id, isActive: true }, { onSuccess: () => onNotice(`${user.fullName} can sign in again.`) })
            }
          >
            Turn account on
          </Button>
        </>
      )}
      <ConfirmDialog
        open={asking}
        title={`Turn off ${user.fullName}’s account?`}
        confirmLabel="Turn account off"
        danger
        busy={setActive.isPending}
        error={setActive.error}
        onCancel={() => setAsking(false)}
        onConfirm={() =>
          setActive.mutate(
            { id: user.id, isActive: false },
            {
              onSuccess: () => {
                setAsking(false);
                onNotice(`${user.fullName}’s account is off.`);
              },
            },
          )
        }
      >
        <p>{user.fullName} will be signed out and won’t be able to sign in until you turn the account back on.</p>
      </ConfirmDialog>
    </Panel>
  );
}

export function ManageAccount({
  user,
  schoolId,
  onNotice,
}: {
  user: AccountSummary;
  // Principal ke liye school ka id (Super Admin ke raste se). Teacher / Parent ke liye khali.
  schoolId?: string;
  onNotice: (m: string) => void;
}) {
  return (
    <>
      <DetailsPanel user={user} schoolId={schoolId} onNotice={onNotice} />
      <PasswordPanel user={user} schoolId={schoolId} />
      <AccessPanel user={user} schoolId={schoolId} onNotice={onNotice} />
    </>
  );
}
