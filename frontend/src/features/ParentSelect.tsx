"use client";

import Link from "next/link";
import { Select } from "@/components/ui/Select";
import { useAccountOptions } from "@/lib/queries";

interface ParentSelectProps {
  label: string;
  value: string;
  onChange: (userId: string) => void;
  // Jo parents pehle se is student se juray hain, unhe dobara nahi dikhate.
  exclude?: string[];
  emptyLabel: string;
  error?: string;
}

export function ParentSelect({ label, value, onChange, exclude = [], emptyLabel, error }: ParentSelectProps) {
  const parents = useAccountOptions("PARENT");
  const options = (parents.data?.items ?? []).filter((p) => !exclude.includes(p.id));
  const total = parents.data?.total ?? 0;

  const hint = parents.error ? (
    "Couldn’t load parent accounts. Reload the page and try again."
  ) : parents.data && total === 0 ? (
    <>
      No parent accounts yet. Add one under <Link href="/people" className="font-semibold text-brand underline">People</Link>.
    </>
  ) : parents.data && total > parents.data.items.length ? (
    `Showing the first ${parents.data.items.length} of ${total} parent accounts.`
  ) : undefined;

  return (
    <Select
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={parents.isPending || !!parents.error}
      error={error}
      hint={hint}
    >
      <option value="">{emptyLabel}</option>
      {options.map((p) => (
        <option key={p.id} value={p.id}>
          {`${p.fullName} (${p.email})`}
        </option>
      ))}
    </Select>
  );
}
