"use client";

import Link from "next/link";
import { Select } from "@/components/ui/Select";
import { useSectionOptions } from "@/lib/queries";

interface SectionSelectProps {
  label: string;
  value: string;
  onChange: (sectionId: string) => void;
  // Student ka maujooda section: bhar jane par bhi choose karne diya jata hai.
  currentSectionId?: string | null;
  error?: string;
}

export function SectionSelect({ label, value, onChange, currentSectionId, error }: SectionSelectProps) {
  const { groups, pending, error: loadError, hasClasses } = useSectionOptions();
  const hasSections = groups.some((g) => g.sections.length > 0);

  const hint = loadError ? (
    "Couldn’t load the sections. Reload the page and try again."
  ) : !pending && !hasSections ? (
    <>
      No sections yet. Add a class and its sections under <Link href="/classes" className="font-semibold text-brand underline">Classes</Link>.
    </>
  ) : undefined;

  return (
    <Select
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={pending || !!loadError || (!hasClasses && !pending)}
      error={error}
      hint={hint}
    >
      <option value="">No section yet</option>
      {groups
        .filter((g) => g.sections.length > 0)
        .map((g) => (
          <optgroup key={g.id} label={g.name}>
            {g.sections.map((s) => {
              const full = s.studentCount >= s.capacity;
              const current = s.id === currentSectionId;
              const state = current ? "current, " : full ? "full, " : "";
              return (
                <option key={s.id} value={s.id} disabled={full && !current}>
                  {`Section ${s.name} (${state}${s.studentCount} of ${s.capacity})`}
                </option>
              );
            })}
          </optgroup>
        ))}
    </Select>
  );
}
