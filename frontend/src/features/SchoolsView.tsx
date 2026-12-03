"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import type { Tone } from "@/components/ui/Badge";
import { Meter } from "@/components/ui/Meter";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { SearchBox } from "@/components/ui/SearchBox";
import { EmptyNotice, ErrorNotice, RowsSkeleton } from "@/components/ui/States";
import { formatMoney, formatNumber } from "@/lib/format";
import { useSchools } from "@/lib/queries";
import type { SchoolStatus } from "@/lib/types";
import { useDebounced } from "@/lib/use-debounced";

const STATUS: Record<SchoolStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "good" },
  inactive: { label: "Inactive", tone: "neutral" },
  suspended: { label: "Suspended", tone: "bad" },
};

export function SchoolsView() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search.trim());
  const { data, error, isPending, isFetching, refetch } = useSchools({ page, search: debounced });

  return (
    <>
      <PageHeader
        title="Schools"
        description={data ? `${formatNumber(data.total)} ${data.total === 1 ? "school" : "schools"} on the platform.` : "Every school on the platform."}
        actions={
          <SearchBox
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search by name or code"
          />
        }
      />

      {error && !data ? (
        <ErrorNotice what="schools" error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <RowsSkeleton />
      ) : data.items.length === 0 ? (
        <EmptyNotice>{debounced ? `No schools match “${debounced}”.` : "No schools have been added yet."}</EmptyNotice>
      ) : (
        <div className={isFetching ? "opacity-70 transition-opacity" : "transition-opacity"}>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-ink/70 text-sm text-muted">
                <th scope="col" className="py-2 pr-4 font-semibold">School</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Status</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Students</th>
                <th scope="col" className="hidden py-2 text-right font-semibold md:table-cell">Monthly rent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {data.items.map((school) => (
                <tr key={school.id}>
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold">{school.name}</p>
                    <p className="figures text-sm text-muted">{school.code}</p>
                  </td>
                  <td className="py-3.5 pr-4">
                    <Badge tone={STATUS[school.status].tone}>{STATUS[school.status].label}</Badge>
                  </td>
                  <td className="w-44 py-3.5 pr-4">
                    <p className="figures mb-1.5 text-sm">
                      {formatNumber(school.activeStudents)} of {formatNumber(school.studentLimit)}
                    </p>
                    <Meter
                      value={school.activeStudents}
                      max={school.studentLimit}
                      label={`${school.name} student seats`}
                    />
                  </td>
                  <td className="figures hidden py-3.5 text-right md:table-cell">{formatMoney(school.monthlyRent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />
        </div>
      )}
    </>
  );
}
