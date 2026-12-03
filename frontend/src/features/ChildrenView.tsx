"use client";

import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyNotice, ErrorNotice, RowsSkeleton } from "@/components/ui/States";
import { useStudents } from "@/lib/queries";
import { STUDENT_STATUS, placement } from "@/lib/student-meta";

export function ChildrenView() {
  const { data, error, isPending, refetch } = useStudents({ page: 1, search: "" });

  return (
    <>
      <PageHeader title="My children" description="The students linked to your account." />

      {error && !data ? (
        <ErrorNotice what="your children" error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <RowsSkeleton rows={2} />
      ) : data.items.length === 0 ? (
        <EmptyNotice>No children are linked to your account yet. Ask the school office to link them.</EmptyNotice>
      ) : (
        <ul className="max-w-2xl divide-y divide-rule border-y-2 border-ink/70">
          {data.items.map((s) => (
            <li key={s.id} className="flex flex-wrap items-start justify-between gap-3 py-5">
              <div>
                <p className="font-display text-2xl font-semibold">{s.fullName}</p>
                <p className="mt-0.5 text-muted">{placement(s.className, s.sectionName)}</p>
                <p className="figures mt-0.5 text-sm text-muted">Admission no. {s.admissionNo}</p>
              </div>
              <Badge tone={STUDENT_STATUS[s.status].tone}>{STUDENT_STATUS[s.status].label}</Badge>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
