"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { FormError } from "@/components/ui/FormError";
import { Select } from "@/components/ui/Select";
import { hasErrors, useFieldErrors } from "@/lib/forms";
import type { Errors } from "@/lib/forms";
import { useCreateClass, useCreateSection, useUpdateClass, useUpdateSection } from "@/lib/mutations";
import { useAccountOptions } from "@/lib/queries";
import type { ClassRow, SectionRow } from "@/lib/types";

function FormActions({ busy, label, onCancel }: { busy: boolean; label: string; onCancel: () => void }) {
  return (
    <div className="flex flex-wrap justify-end gap-3 pt-1">
      <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
        Cancel
      </Button>
      <Button type="submit" loading={busy}>
        {label}
      </Button>
    </div>
  );
}

function focusFirstInvalid(form: HTMLFormElement | null) {
  requestAnimationFrame(() => form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}

export function ClassForm({
  cls,
  nextOrder,
  onDone,
  onCancel,
}: {
  cls?: ClassRow;
  nextOrder: number;
  onDone: (message: string) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const create = useCreateClass();
  const update = useUpdateClass();
  const [name, setName] = useState(cls?.name ?? "");
  const [order, setOrder] = useState(String(cls?.sortOrder ?? nextOrder));
  const { errors, setErrors, edit } = useFieldErrors<"name" | "order">();
  const mutation = cls ? update : create;

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Errors<"name" | "order"> = {};
    const trimmed = name.trim();
    if (!trimmed) found.name = "Enter a class name, for example Grade 1.";
    else if (trimmed.length > 50) found.name = "Use 50 characters or fewer.";
    const n = Number(order);
    if (order.trim() === "" || !Number.isInteger(n) || n < 0 || n > 1000) found.order = "Use a whole number from 0 to 1000.";
    setErrors(found);
    if (hasErrors(found)) return focusFirstInvalid(ref.current);

    const body = { name: trimmed, sortOrder: n };
    if (cls) update.mutate({ id: cls.id, body }, { onSuccess: () => onDone(`Saved ${trimmed}.`) });
    else create.mutate(body, { onSuccess: () => onDone(`Added ${trimmed}.`) });
  }

  return (
    <form ref={ref} onSubmit={submit} noValidate className="space-y-4">
      <Field label="Class name" value={name} onChange={(e) => edit("name", setName, e.target.value)} error={errors.name} autoComplete="off" required />
      <Field
        label="Order in lists"
        type="number"
        inputMode="numeric"
        min={0}
        max={1000}
        value={order}
        onChange={(e) => edit("order", setOrder, e.target.value)}
        error={errors.order}
        hint="Classes are listed from the lowest number to the highest."
        className="figures"
      />
      <FormError error={mutation.error} />
      <FormActions busy={mutation.isPending} label={cls ? "Save class" : "Add class"} onCancel={onCancel} />
    </form>
  );
}

export function SectionForm({
  classId,
  section,
  onDone,
  onCancel,
}: {
  classId: string;
  section?: SectionRow;
  onDone: (message: string) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const create = useCreateSection();
  const update = useUpdateSection();
  const teachers = useAccountOptions("TEACHER");
  const [name, setName] = useState(section?.name ?? "");
  const [capacity, setCapacity] = useState(String(section?.capacity ?? 40));
  const [teacherId, setTeacherId] = useState(section?.classTeacherId ?? "");
  const { errors, setErrors, edit } = useFieldErrors<"name" | "capacity">();
  const mutation = section ? update : create;

  function submit(e: FormEvent) {
    e.preventDefault();
    const found: Errors<"name" | "capacity"> = {};
    const trimmed = name.trim();
    if (!trimmed) found.name = "Enter a section name, for example A.";
    else if (trimmed.length > 20) found.name = "Use 20 characters or fewer.";
    const n = Number(capacity);
    if (capacity.trim() === "" || !Number.isInteger(n) || n < 1 || n > 200) found.capacity = "Use a whole number from 1 to 200.";
    setErrors(found);
    if (hasErrors(found)) return focusFirstInvalid(ref.current);

    const body = { name: trimmed, capacity: n, classTeacherId: teacherId || null };
    if (section) update.mutate({ id: section.id, body }, { onSuccess: () => onDone(`Saved section ${trimmed}.`) });
    else create.mutate({ classId, body }, { onSuccess: () => onDone(`Added section ${trimmed}.`) });
  }

  return (
    <form ref={ref} onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Section name" value={name} onChange={(e) => edit("name", setName, e.target.value)} error={errors.name} autoComplete="off" required />
        <Field
          label="Seats"
          type="number"
          inputMode="numeric"
          min={1}
          max={200}
          value={capacity}
          onChange={(e) => edit("capacity", setCapacity, e.target.value)}
          error={errors.capacity}
          className="figures"
        />
      </div>
      <Select
        label="Class teacher"
        value={teacherId}
        onChange={(e) => setTeacherId(e.target.value)}
        disabled={teachers.isPending}
        hint={
          teachers.error
            ? "Couldn’t load teachers. Reload the page and try again."
            : teachers.data && teachers.data.total === 0
              ? "No teacher accounts yet. Add one under People."
              : undefined
        }
      >
        <option value="">Not assigned</option>
        {(teachers.data?.items ?? []).map((t) => (
          <option key={t.id} value={t.id}>
            {t.fullName}
          </option>
        ))}
        {/* Band kiya hua teacher bhi dikhta rahe, warna edit par chup chap hat jata */}
        {section?.classTeacherId && !(teachers.data?.items ?? []).some((t) => t.id === section.classTeacherId) ? (
          <option value={section.classTeacherId}>{section.classTeacherName ?? "Current teacher"} (account off)</option>
        ) : null}
      </Select>
      <FormError error={mutation.error} />
      <FormActions busy={mutation.isPending} label={section ? "Save section" : "Add section"} onCancel={onCancel} />
    </form>
  );
}
