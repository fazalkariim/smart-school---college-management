"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { SearchBox } from "@/components/ui/SearchBox";
import { EmptyNotice, ErrorNotice, RowsSkeleton } from "@/components/ui/States";
import { useAuth } from "@/lib/auth";
import { formatNumber } from "@/lib/format";
import { useStudents } from "@/lib/queries";
import { STUDENT_STATUS, placement } from "@/lib/student-meta";
import type { StudentStatus } from "@/lib/types";
import { useDebounced } from "@/lib/use-debounced";
import { AddStudentDialog } from "./AddStudentDialog";
import { Notice } from "./Notice";
import { StudentSheet } from "./StudentSheet";

const FILTERS: { value: StudentStatus | undefined; label: string }[] = [
  { value: undefined, label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "LEFT", label: "Left" },
  { value: "GRADUATED", label: "Graduated" },
];

export function StudentsView() {
  const { state } = useAuth();
  const role = state.status === "authenticated" ? state.user.role : null;
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StudentStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const canEdit = role === "PRINCIPAL";
  const debounced = useDebounced(search.trim());
  const { data, error, isPending, isFetching, refetch } = useStudents({ page, search: debounced, status });

  const description =
    role === "TEACHER"
      ? "Students in the sections you teach."
      : data
        ? `${formatNumber(data.total)} ${data.total === 1 ? "student" : "students"} ${status || debounced ? "match" : "in your school"}.`
        : "Everyone enrolled in your school.";

  return (
    <>
      <PageHeader
        title="Students"
        description={description}
        actions={
          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <SearchBox
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search name or admission no."
            />
            {canEdit ? (
              <Button
                onClick={() => {
                  setNotice(null);
                  setAdding(true);
                }}
              >
                Add student
              </Button>
            ) : null}
          </div>
        }
      />

      <Notice message={notice} onDismiss={() => setNotice(null)} />

      <div role="group" aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.label}
            type="button"
            aria-pressed={status === f.value}
            onClick={() => {
              setStatus(f.value);
              setPage(1);
            }}
            className={`min-h-9 rounded-full border px-4 text-sm font-semibold transition-colors ${
              status === f.value ? "border-brand bg-brand text-white" : "border-rule bg-sheet text-ink hover:bg-brand-wash"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && !data ? (
        <ErrorNotice what="students" error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <RowsSkeleton />
      ) : data.items.length === 0 ? (
        <EmptyNotice>
          {debounced || status
            ? "No students match these filters."
            : role === "TEACHER"
              ? "No students are in your sections yet."
              : "No students have been admitted yet. Use Add student to enter the first one."}
        </EmptyNotice>
      ) : (
        <div className={isFetching ? "opacity-70 transition-opacity" : "transition-opacity"}>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-ink/70 text-sm text-muted">
                <th scope="col" className="py-2 pr-4 font-semibold">Admission no.</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Student</th>
                <th scope="col" className="hidden py-2 pr-4 font-semibold md:table-cell">Class</th>
                <th scope="col" className="py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {data.items.map((s) => (
                <tr key={s.id}>
                  <td className="figures py-3.5 pr-4 font-medium">{s.admissionNo}</td>
                  <td className="py-3.5 pr-4">
                    {canEdit ? (
                      <button
                        type="button"
                        onClick={() => {
                          setNotice(null);
                          setOpenId(s.id);
                        }}
                        className="text-left font-semibold underline-offset-2 hover:text-brand hover:underline"
                      >
                        {s.fullName}
                      </button>
                    ) : (
                      <p className="font-semibold">{s.fullName}</p>
                    )}
                    {s.fatherName ? <p className="text-sm text-muted">Father: {s.fatherName}</p> : null}
                    <p className="text-sm text-muted md:hidden">{placement(s.className, s.sectionName)}</p>
                  </td>
                  <td className="hidden py-3.5 pr-4 text-muted md:table-cell">{placement(s.className, s.sectionName)}</td>
                  <td className="py-3.5">
                    <Badge tone={STUDENT_STATUS[s.status].tone}>{STUDENT_STATUS[s.status].label}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />
        </div>
      )}

      {canEdit ? (
        <>
          <AddStudentDialog open={adding} onClose={() => setAdding(false)} onAdded={setNotice} />
          <StudentSheet studentId={openId} onClose={() => setOpenId(null)} onNotice={setNotice} />
        </>
      ) : null}
    </>
  );
}
