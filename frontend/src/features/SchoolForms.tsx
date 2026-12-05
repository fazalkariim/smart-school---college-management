"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { FormError } from "@/components/ui/FormError";
import { Meter } from "@/components/ui/Meter";
import { ErrorNotice, RowsSkeleton } from "@/components/ui/States";
import { formatNumber } from "@/lib/format";
import { MONEY_PATTERN, SLUG_PATTERN, hasErrors, useFieldErrors } from "@/lib/forms";
import type { Errors } from "@/lib/forms";
import { useAddPrincipal, useCreateSchool, useSetSchoolStatus, useUpdateSchool } from "@/lib/mutations";
import { usePrincipals, useSchoolDetail, useSchoolUsage } from "@/lib/queries";
import { SCHOOL_STATUS } from "@/lib/school-meta";
import type { PrincipalRow, SchoolDetail, SchoolStatus } from "@/lib/types";
import { ManageAccount, Panel, PasswordField, focusFirstInvalid, validateEmail, validateName, validatePassword } from "./AccountForms";
import { Notice } from "./Notice";

// ---------- validation (backend ke DTO rules; asli faisla backend ka) ----------

function validateSchoolName(value: string): string | undefined {
  const v = value.trim();
  if (v.length < 2) return "Enter the school’s name.";
  if (v.length > 150) return "Use 150 characters or fewer.";
  return undefined;
}

function validateSlug(value: string): string | undefined {
  const v = value.trim();
  if (!v) return undefined;
  if (v.length < 3 || v.length > 100 || !SLUG_PATTERN.test(v)) {
    return "Use 3 to 100 lowercase letters, numbers and hyphens, like al-noor.";
  }
  return undefined;
}

function validateLimit(value: string, minimum = 1): string | undefined {
  const v = value.trim();
  if (!/^\d+$/.test(v)) return "Enter a whole number of students.";
  const n = Number(v);
  if (n < minimum) return minimum > 1 ? `Can’t be lower than the ${formatNumber(minimum)} active students.` : "Enter at least 1.";
  if (n > 1_000_000) return "Use 1,000,000 or fewer.";
  return undefined;
}

function validateMoney(value: string): string | undefined {
  return MONEY_PATTERN.test(value.trim()) ? undefined : "Enter an amount like 15000 or 15000.50.";
}

const moneyText = (value: string) => String(Number(value));

// ---------- add a school ----------

type AddKeys = "name" | "slug" | "limit" | "monthly" | "yearly" | "pName" | "pEmail" | "pPassword";

export function AddSchoolForm({ onDone, onCancel }: { onDone: (message: string) => void; onCancel: () => void }) {
  const ref = useRef<HTMLFormElement>(null);
  const create = useCreateSchool();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [limit, setLimit] = useState("40");
  const [monthly, setMonthly] = useState("0");
  const [yearly, setYearly] = useState("0");
  const [pName, setPName] = useState("");
  const [pEmail, setPEmail] = useState("");
  const [pPassword, setPPassword] = useState("");
  const { errors, setErrors, edit } = useFieldErrors<AddKeys>();

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Errors<AddKeys> = {};
    const checks: [AddKeys, string | undefined][] = [
      ["name", validateSchoolName(name)],
      ["slug", validateSlug(slug)],
      ["limit", validateLimit(limit)],
      ["monthly", validateMoney(monthly)],
      ["yearly", validateMoney(yearly)],
      ["pName", validateName(pName)],
      ["pEmail", validateEmail(pEmail)],
      ["pPassword", validatePassword(pPassword)],
    ];
    for (const [key, message] of checks) if (message) found[key] = message;
    setErrors(found);
    if (hasErrors(found)) return focusFirstInvalid(ref.current);

    create.mutate(
      {
        name: name.trim(),
        ...(slug.trim() ? { slug: slug.trim() } : {}),
        studentLimit: Number(limit),
        monthlyRent: Number(monthly),
        yearlyRent: Number(yearly),
        principal: { fullName: pName.trim(), email: pEmail.trim().toLowerCase(), password: pPassword },
      },
      {
        onSuccess: ({ school, principal }) =>
          onDone(
            `Added ${school.name} with school code ${school.code}.${
              principal
                ? ` ${principal.fullName} signs in with that code, ${principal.email} and the password you just set.`
                : ""
            }`,
          ),
      },
    );
  }

  return (
    <form ref={ref} onSubmit={submit} noValidate className="space-y-4">
      <Field label="School name" value={name} onChange={(e) => edit("name", setName, e.target.value)} error={errors.name} autoComplete="off" required />
      <Field
        label="Web address name"
        value={slug}
        onChange={(e) => edit("slug", setSlug, e.target.value)}
        error={errors.slug}
        hint="Optional. Lowercase letters, numbers and hyphens, like al-noor."
        autoComplete="off"
        spellCheck={false}
      />
      <Field
        label="Student limit"
        value={limit}
        onChange={(e) => edit("limit", setLimit, e.target.value)}
        error={errors.limit}
        hint="How many active students the school can have. You can change it later."
        inputMode="numeric"
        autoComplete="off"
        className="figures"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Monthly rent (Rs)" value={monthly} onChange={(e) => edit("monthly", setMonthly, e.target.value)} error={errors.monthly} inputMode="decimal" autoComplete="off" className="figures" />
        <Field label="Yearly rent (Rs)" value={yearly} onChange={(e) => edit("yearly", setYearly, e.target.value)} error={errors.yearly} inputMode="decimal" autoComplete="off" className="figures" />
      </div>

      <fieldset className="space-y-4 border-t border-rule pt-4">
        <legend className="font-display text-lg font-semibold">Principal’s sign-in</legend>
        <p className="-mt-2 text-sm text-muted">The principal creates the teacher and parent accounts, so the school needs one to start.</p>
        <Field label="Principal’s full name" value={pName} onChange={(e) => edit("pName", setPName, e.target.value)} error={errors.pName} autoComplete="off" required />
        <Field label="Principal’s email" type="email" value={pEmail} onChange={(e) => edit("pEmail", setPEmail, e.target.value)} error={errors.pEmail} autoComplete="off" required />
        <PasswordField
          label="Password for their first sign-in"
          value={pPassword}
          onChange={(v) => edit("pPassword", setPPassword, v)}
          error={errors.pPassword}
          hint="Share it with them directly. They can change it after signing in."
        />
      </fieldset>

      <FormError error={create.error} />
      <div className="flex flex-wrap justify-end gap-3 pt-1">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={create.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={create.isPending}>
          Add school
        </Button>
      </div>
    </form>
  );
}

// ---------- add a principal to an existing school ----------

export function AddPrincipalForm({
  schoolId,
  schoolCode,
  onDone,
  onCancel,
}: {
  schoolId: string;
  schoolCode: string;
  onDone: (message: string) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const add = useAddPrincipal(schoolId);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { errors, setErrors, edit } = useFieldErrors<"fullName" | "email" | "password">();

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Errors<"fullName" | "email" | "password"> = {};
    const checks: ["fullName" | "email" | "password", string | undefined][] = [
      ["fullName", validateName(fullName)],
      ["email", validateEmail(email)],
      ["password", validatePassword(password)],
    ];
    for (const [key, message] of checks) if (message) found[key] = message;
    setErrors(found);
    if (hasErrors(found)) return focusFirstInvalid(ref.current);

    add.mutate(
      { fullName: fullName.trim(), email: email.trim().toLowerCase(), password },
      {
        onSuccess: (p) =>
          onDone(`Added ${p.fullName}. They sign in with school code ${schoolCode}, ${p.email} and the password you just set.`),
      },
    );
  }

  return (
    <form ref={ref} onSubmit={submit} noValidate className="space-y-4">
      <Field label="Full name" value={fullName} onChange={(e) => edit("fullName", setFullName, e.target.value)} error={errors.fullName} autoComplete="off" required />
      <Field label="Email" type="email" value={email} onChange={(e) => edit("email", setEmail, e.target.value)} error={errors.email} autoComplete="off" required />
      <PasswordField
        label="Password for their first sign-in"
        value={password}
        onChange={(v) => edit("password", setPassword, v)}
        error={errors.password}
        hint="Share it with them directly. They can change it after signing in."
      />
      <FormError error={add.error} />
      <div className="flex flex-wrap justify-end gap-3 pt-1">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={add.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={add.isPending}>
          Add principal
        </Button>
      </div>
    </form>
  );
}

// ---------- manage a school ----------

function DetailsPanel({ school, onNotice }: { school: SchoolDetail; onNotice: (m: string) => void }) {
  const ref = useRef<HTMLFormElement>(null);
  const update = useUpdateSchool(school.id);
  const [name, setName] = useState(school.name);
  const [slug, setSlug] = useState(school.slug ?? "");
  const [monthly, setMonthly] = useState(moneyText(school.monthlyRent));
  const [yearly, setYearly] = useState(moneyText(school.yearlyRent));
  const { errors, setErrors, edit } = useFieldErrors<"name" | "slug" | "monthly" | "yearly">();

  const dirty =
    name.trim() !== school.name ||
    slug.trim() !== (school.slug ?? "") ||
    Number(monthly) !== Number(school.monthlyRent) ||
    Number(yearly) !== Number(school.yearlyRent);

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Errors<"name" | "slug" | "monthly" | "yearly"> = {};
    const slugError = validateSlug(slug) ?? (school.slug && !slug.trim() ? "A web address name can be changed but not removed." : undefined);
    const checks: ["name" | "slug" | "monthly" | "yearly", string | undefined][] = [
      ["name", validateSchoolName(name)],
      ["slug", slugError],
      ["monthly", validateMoney(monthly)],
      ["yearly", validateMoney(yearly)],
    ];
    for (const [key, message] of checks) if (message) found[key] = message;
    setErrors(found);
    if (hasErrors(found)) return focusFirstInvalid(ref.current);

    update.mutate(
      {
        name: name.trim(),
        ...(slug.trim() && slug.trim() !== (school.slug ?? "") ? { slug: slug.trim() } : {}),
        monthlyRent: Number(monthly),
        yearlyRent: Number(yearly),
      },
      { onSuccess: (s) => onNotice(`Saved ${s.name}.`) },
    );
  }

  return (
    <Panel title="Details">
      <form ref={ref} onSubmit={submit} noValidate className="space-y-4">
        <Field label="School name" value={name} onChange={(e) => edit("name", setName, e.target.value)} error={errors.name} autoComplete="off" />
        <Field
          label="Web address name"
          value={slug}
          onChange={(e) => edit("slug", setSlug, e.target.value)}
          error={errors.slug}
          hint="Lowercase letters, numbers and hyphens."
          autoComplete="off"
          spellCheck={false}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Monthly rent (Rs)" value={monthly} onChange={(e) => edit("monthly", setMonthly, e.target.value)} error={errors.monthly} inputMode="decimal" autoComplete="off" className="figures" />
          <Field label="Yearly rent (Rs)" value={yearly} onChange={(e) => edit("yearly", setYearly, e.target.value)} error={errors.yearly} inputMode="decimal" autoComplete="off" className="figures" />
        </div>
        <FormError error={update.error} />
        <Button type="submit" variant="secondary" loading={update.isPending} disabled={!dirty}>
          Save details
        </Button>
      </form>
    </Panel>
  );
}

function SeatsPanel({ school, onNotice }: { school: SchoolDetail; onNotice: (m: string) => void }) {
  const usage = useSchoolUsage(school.id);
  const update = useUpdateSchool(school.id);
  const [limit, setLimit] = useState(String(school.studentLimit));
  const [error, setError] = useState<string | undefined>();
  const used = usage.data?.activeStudents ?? 0;
  const dirty = limit.trim() !== String(school.studentLimit);

  function submit(e: FormEvent) {
    e.preventDefault();
    const found = validateLimit(limit, used || 1);
    setError(found);
    if (found) return;
    update.mutate({ studentLimit: Number(limit) }, { onSuccess: (s) => onNotice(`${s.name} can now have ${formatNumber(s.studentLimit)} active students.`) });
  }

  return (
    <Panel title="Seats">
      {usage.data ? (
        <div className="mb-4">
          <p className="figures mb-1.5 text-sm">
            {formatNumber(usage.data.activeStudents)} of {formatNumber(school.studentLimit)} seats in use
          </p>
          <Meter value={usage.data.activeStudents} max={school.studentLimit} label={`${school.name} student seats`} />
        </div>
      ) : null}
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field
          label="Student limit"
          value={limit}
          onChange={(e) => {
            setLimit(e.target.value);
            setError(undefined);
          }}
          error={error}
          hint="The most active students this school can have. Students who left or graduated don’t count."
          inputMode="numeric"
          autoComplete="off"
          className="figures"
        />
        <FormError error={update.error} />
        <Button type="submit" variant="secondary" loading={update.isPending} disabled={!dirty}>
          Save limit
        </Button>
      </form>
    </Panel>
  );
}

function StatusPanel({ school, onNotice }: { school: SchoolDetail; onNotice: (m: string) => void }) {
  const setStatus = useSetSchoolStatus(school.id);
  const [asking, setAsking] = useState<Exclude<SchoolStatus, "active"> | null>(null);
  const meta = SCHOOL_STATUS[school.status];

  return (
    <Panel title="Access">
      <p className="mb-2 flex items-center gap-2">
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </p>
      <p className="mb-3 text-muted">{meta.blurb}</p>
      {school.status === "active" ? (
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              setStatus.reset();
              setAsking("inactive");
            }}
          >
            Make inactive
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setStatus.reset();
              setAsking("suspended");
            }}
          >
            Suspend school
          </Button>
        </div>
      ) : (
        <>
          <FormError error={setStatus.error} />
          <Button
            variant="secondary"
            loading={setStatus.isPending}
            onClick={() => setStatus.mutate("active", { onSuccess: () => onNotice(`${school.name} is active again.`) })}
          >
            Reactivate school
          </Button>
        </>
      )}
      <ConfirmDialog
        open={asking !== null}
        title={asking === "suspended" ? `Suspend ${school.name}?` : `Make ${school.name} inactive?`}
        confirmLabel={asking === "suspended" ? "Suspend school" : "Make inactive"}
        danger
        busy={setStatus.isPending}
        error={setStatus.error}
        onCancel={() => setAsking(null)}
        onConfirm={() => {
          if (!asking) return;
          setStatus.mutate(asking, {
            onSuccess: () => {
              setAsking(null);
              onNotice(`${school.name} is now ${SCHOOL_STATUS[asking].label.toLowerCase()}.`);
            },
          });
        }}
      >
        <p>
          Everyone at {school.name} is signed out right away and can’t sign in until you reactivate the school. Its records are kept.
        </p>
      </ConfirmDialog>
    </Panel>
  );
}

function PrincipalsPanel({ school, onNotice }: { school: SchoolDetail; onNotice: (m: string) => void }) {
  const principals = usePrincipals(school.id);
  const [adding, setAdding] = useState(false);
  const [managedId, setManagedId] = useState<string | null>(null);
  const managed: PrincipalRow | null = principals.data?.find((p) => p.id === managedId) ?? null;

  return (
    <Panel title="Principals">
      {principals.error && !principals.data ? (
        <ErrorNotice what="principals" error={principals.error} onRetry={() => void principals.refetch()} />
      ) : principals.isPending ? (
        <RowsSkeleton />
      ) : principals.data.length === 0 ? (
        <p className="mb-3 text-muted">This school has no principal yet, so nobody can sign in. Add one.</p>
      ) : (
        <ul className="mb-3 divide-y divide-rule border-y border-rule">
          {principals.data.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-semibold">{p.fullName}</p>
                <p className="break-all text-sm text-muted">{p.email}</p>
                <Badge tone={p.isActive ? "good" : "warn"}>{p.isActive ? "Can sign in" : "Account off"}</Badge>
              </div>
              <Button variant="quiet" onClick={() => setManagedId(p.id)} aria-label={`Manage ${p.fullName}`}>
                Manage
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" onClick={() => setAdding(true)}>
        Add principal
      </Button>

      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        title="Add a principal"
        description={`They sign in with school code ${school.code}, their email and the password you set here.`}
      >
        <AddPrincipalForm
          schoolId={school.id}
          schoolCode={school.code}
          onCancel={() => setAdding(false)}
          onDone={(message) => {
            setAdding(false);
            onNotice(message);
          }}
        />
      </Dialog>

      <Dialog
        open={managedId !== null}
        onClose={() => setManagedId(null)}
        title={managed?.fullName ?? "Principal"}
        description={managed ? managed.email : undefined}
      >
        {managed ? <ManageAccount key={managed.id} user={managed} schoolId={school.id} onNotice={onNotice} /> : null}
      </Dialog>
    </Panel>
  );
}

export function ManageSchool({ schoolId }: { schoolId: string }) {
  const detail = useSchoolDetail(schoolId);
  const [notice, setNotice] = useState<string | null>(null);

  if (detail.error && !detail.data) {
    return <ErrorNotice what="this school" error={detail.error} onRetry={() => void detail.refetch()} />;
  }
  if (!detail.data) return <RowsSkeleton />;
  const school = detail.data;

  return (
    <>
      <Notice message={notice} onDismiss={() => setNotice(null)} />
      <DetailsPanel school={school} onNotice={setNotice} />
      <SeatsPanel school={school} onNotice={setNotice} />
      <StatusPanel school={school} onNotice={setNotice} />
      <PrincipalsPanel school={school} onNotice={setNotice} />
    </>
  );
}
