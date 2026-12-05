"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { FormError } from "@/components/ui/FormError";
import { Select } from "@/components/ui/Select";
import { PHONE_PATTERN, hasErrors, todayIso } from "@/lib/forms";
import type { Errors } from "@/lib/forms";
import type { NewStudent, StudentChanges } from "@/lib/mutations";
import type { Gender, ParentRelation, StudentRow } from "@/lib/types";
import { ParentSelect } from "./ParentSelect";
import { SectionSelect } from "./SectionSelect";

export interface StudentFormValues {
  fullName: string;
  fatherName: string;
  gender: Gender | "";
  dateOfBirth: string;
  admissionNo: string;
  admissionDate: string;
  phone: string;
  address: string;
}

export interface StudentFormResult {
  values: StudentFormValues;
  sectionId: string;
  parentUserId: string;
  relation: ParentRelation;
}

const EMPTY: StudentFormValues = {
  fullName: "",
  fatherName: "",
  gender: "",
  dateOfBirth: "",
  admissionNo: "",
  admissionDate: "",
  phone: "",
  address: "",
};

export const RELATION_LABEL: Record<ParentRelation, string> = {
  FATHER: "Father",
  MOTHER: "Mother",
  GUARDIAN: "Guardian",
  OTHER: "Other",
};

export function valuesOf(s: StudentRow): StudentFormValues {
  return {
    fullName: s.fullName,
    fatherName: s.fatherName ?? "",
    gender: s.gender,
    dateOfBirth: s.dateOfBirth ?? "",
    admissionNo: s.admissionNo,
    admissionDate: s.admissionDate,
    phone: s.phone ?? "",
    address: s.address ?? "",
  };
}

export function toNewStudent(r: StudentFormResult): NewStudent {
  const v = r.values;
  const text = (s: string) => s.trim();
  return {
    fullName: text(v.fullName),
    gender: v.gender as Gender,
    ...(text(v.fatherName) ? { fatherName: text(v.fatherName) } : {}),
    ...(v.dateOfBirth ? { dateOfBirth: v.dateOfBirth } : {}),
    ...(text(v.admissionNo) ? { admissionNo: text(v.admissionNo) } : {}),
    ...(v.admissionDate ? { admissionDate: v.admissionDate } : {}),
    ...(text(v.phone) ? { phone: text(v.phone) } : {}),
    ...(text(v.address) ? { address: text(v.address) } : {}),
    ...(r.sectionId ? { sectionId: r.sectionId } : {}),
    ...(r.parentUserId ? { parents: [{ userId: r.parentUserId, relation: r.relation }] } : {}),
  };
}

// Khali kiye gaye optional fields null ban kar jate hain, taake purani value hat jaye.
export function toChanges(v: StudentFormValues): StudentChanges {
  const text = (s: string) => s.trim();
  return {
    fullName: text(v.fullName),
    gender: v.gender as Gender,
    fatherName: text(v.fatherName) || null,
    dateOfBirth: v.dateOfBirth || null,
    ...(text(v.admissionNo) ? { admissionNo: text(v.admissionNo) } : {}),
    ...(v.admissionDate ? { admissionDate: v.admissionDate } : {}),
    phone: text(v.phone) || null,
    address: text(v.address) || null,
  };
}

function validate(v: StudentFormValues): Errors<keyof StudentFormValues> {
  const errors: Errors<keyof StudentFormValues> = {};
  const name = v.fullName.trim();
  if (name.length < 2) errors.fullName = "Enter the student’s full name.";
  else if (name.length > 150) errors.fullName = "Use 150 characters or fewer.";
  if (v.fatherName.trim().length > 150) errors.fatherName = "Use 150 characters or fewer.";
  if (!v.gender) errors.gender = "Choose a gender.";
  if (v.dateOfBirth && v.dateOfBirth > todayIso()) errors.dateOfBirth = "Date of birth can’t be in the future.";
  if (v.admissionDate && v.admissionDate > todayIso()) errors.admissionDate = "Admission date can’t be in the future.";
  if (v.admissionNo.trim().length > 30) errors.admissionNo = "Use 30 characters or fewer.";
  if (v.phone.trim() && !PHONE_PATTERN.test(v.phone.trim())) errors.phone = "Use 7 to 20 digits, spaces, + or -.";
  if (v.address.trim().length > 300) errors.address = "Use 300 characters or fewer.";
  return errors;
}

interface StudentFormProps {
  mode: "create" | "edit";
  initial?: StudentFormValues;
  submitLabel: string;
  busy: boolean;
  error: unknown;
  // Seats khatam hon to naya student nahi ban sakta; form band rehta hai.
  blockedReason?: string;
  onSubmit: (result: StudentFormResult) => void;
  onCancel: () => void;
}

export function StudentForm({ mode, initial, submitLabel, busy, error, blockedReason, onSubmit, onCancel }: StudentFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<StudentFormValues>(initial ?? EMPTY);
  const [sectionId, setSectionId] = useState("");
  const [parentUserId, setParentUserId] = useState("");
  const [relation, setRelation] = useState<ParentRelation>("FATHER");
  const [errors, setErrors] = useState<Errors<keyof StudentFormValues>>({});

  // Field me kuch likhte hi uski purani galti hat jati hai; agla submit sab dobara check karta hai.
  const set = <K extends keyof StudentFormValues>(key: K, value: StudentFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (hasErrors(found)) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    onSubmit({ values, sectionId, parentUserId, relation });
  }

  const max = todayIso();

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
      {blockedReason ? (
        <p role="status" className="rounded-md border border-pencil/40 bg-pencil-wash px-4 py-3 text-sm text-ink">
          {blockedReason}
        </p>
      ) : null}

      <Field
        label="Full name"
        value={values.fullName}
        onChange={(e) => set("fullName", e.target.value)}
        error={errors.fullName}
        autoComplete="off"
        required
      />
      <Field
        label="Father’s name"
        value={values.fatherName}
        onChange={(e) => set("fatherName", e.target.value)}
        error={errors.fatherName}
        autoComplete="off"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Gender"
          value={values.gender}
          onChange={(e) => set("gender", e.target.value as Gender | "")}
          error={errors.gender}
          required
        >
          <option value="">Choose…</option>
          <option value="MALE">Male</option>
          <option value="FEMALE">Female</option>
          <option value="OTHER">Other</option>
        </Select>
        <Field
          label="Date of birth"
          type="date"
          max={max}
          value={values.dateOfBirth}
          onChange={(e) => set("dateOfBirth", e.target.value)}
          error={errors.dateOfBirth}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Admission no."
          value={values.admissionNo}
          onChange={(e) => set("admissionNo", e.target.value)}
          error={errors.admissionNo}
          hint={mode === "create" ? "Leave empty to number it automatically." : undefined}
          autoComplete="off"
          className="figures uppercase"
        />
        <Field
          label="Admission date"
          type="date"
          max={max}
          value={values.admissionDate}
          onChange={(e) => set("admissionDate", e.target.value)}
          error={errors.admissionDate}
          hint={mode === "create" ? "Leave empty for today." : undefined}
        />
      </div>

      <Field
        label="Phone"
        type="tel"
        value={values.phone}
        onChange={(e) => set("phone", e.target.value)}
        error={errors.phone}
        autoComplete="off"
        placeholder="0300-1234567"
      />
      <Field
        label="Address"
        value={values.address}
        onChange={(e) => set("address", e.target.value)}
        error={errors.address}
        autoComplete="off"
      />

      {mode === "create" ? (
        <>
          <SectionSelect label="Class and section" value={sectionId} onChange={setSectionId} />
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
            <ParentSelect
              label="Parent account"
              value={parentUserId}
              onChange={setParentUserId}
              emptyLabel="Link later"
            />
            <Select
              label="Relation"
              value={relation}
              onChange={(e) => setRelation(e.target.value as ParentRelation)}
              disabled={!parentUserId}
            >
              {(Object.keys(RELATION_LABEL) as ParentRelation[]).map((r) => (
                <option key={r} value={r}>
                  {RELATION_LABEL[r]}
                </option>
              ))}
            </Select>
          </div>
        </>
      ) : null}

      <FormError error={error} />

      <div className="flex flex-wrap justify-end gap-3 pt-1">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" loading={busy} disabled={!!blockedReason}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
