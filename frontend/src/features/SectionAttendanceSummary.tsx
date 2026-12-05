"use client";

import { useState } from "react";
import { EmptyNotice, ErrorNotice, RowsSkeleton } from "@/components/ui/States";
import { formatPercent, isLowAttendance } from "@/lib/attendance-meta";
import { addDays, formatDay, monthStart, todayInSchool } from "@/lib/dates";
import { useSectionAttendanceSummary } from "@/lib/queries";
import type { HistoryTarget } from "./AttendanceHistorySheet";

type Preset = "7" | "30" | "month";
const PRESETS: { value: Preset; label: string }[] = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "month", label: "This month" },
];

function rangeFor(preset: Preset) {
  const to = todayInSchool();
  if (preset === "month") return { from: monthStart(to), to };
  return { from: addDays(to, -(Number(preset) - 1)), to };
}

// Section ke har bachay ki hazri ek jagah: kitne din present, absent, late, leave aur kitne percent.
export function SectionAttendanceSummary({
  sectionId,
  onOpenStudent,
}: {
  sectionId: string;
  onOpenStudent: (student: HistoryTarget) => void;
}) {
  const [preset, setPreset] = useState<Preset>("30");
  const range = rangeFor(preset);
  const { data, error, isPending, isFetching, refetch } = useSectionAttendanceSummary(sectionId, range);

  return (
    <div>
      <div role="group" aria-label="Period" className="mb-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            aria-pressed={preset === p.value}
            onClick={() => setPreset(p.value)}
            className={`min-h-9 rounded-full border px-4 text-sm font-semibold transition-colors ${
              preset === p.value ? "border-brand bg-brand text-white" : "border-rule bg-sheet text-ink hover:bg-brand-wash"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {error && !data ? (
        <ErrorNotice what="the summary" error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <RowsSkeleton />
      ) : data.students.length === 0 ? (
        <EmptyNotice>No students are in this section yet.</EmptyNotice>
      ) : (
        <div className={isFetching ? "opacity-70 transition-opacity" : "transition-opacity"}>
          <p className="mb-3 text-muted">
            {data.daysMarked === 0
              ? `Attendance hasn’t been taken in this section between ${formatDay(data.from, "short")} and ${formatDay(data.to, "short")}.`
              : `Attendance was taken on ${data.daysMarked} ${data.daysMarked === 1 ? "day" : "days"} between ${formatDay(data.from, "short")} and ${formatDay(data.to, "short")}.`}
          </p>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-ink/70 text-sm text-muted">
                <th scope="col" className="py-2 pr-4 font-semibold">Student</th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">Present</th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">Absent</th>
                <th scope="col" className="hidden py-2 pr-3 text-right font-semibold sm:table-cell">Late</th>
                <th scope="col" className="hidden py-2 pr-3 text-right font-semibold sm:table-cell">Leave</th>
                <th scope="col" className="py-2 text-right font-semibold">Attended</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {data.students.map((s) => (
                <tr key={s.studentId}>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      onClick={() => onOpenStudent({ id: s.studentId, fullName: s.fullName, admissionNo: s.admissionNo })}
                      className="text-left font-semibold underline-offset-2 hover:text-brand hover:underline"
                    >
                      {s.fullName}
                    </button>
                    <p className="figures text-sm text-muted">{s.admissionNo}</p>
                  </td>
                  <td className="figures py-3 pr-3 text-right">{s.present}</td>
                  <td className="figures py-3 pr-3 text-right">{s.absent}</td>
                  <td className="figures hidden py-3 pr-3 text-right sm:table-cell">{s.late}</td>
                  <td className="figures hidden py-3 pr-3 text-right sm:table-cell">{s.leave}</td>
                  <td
                    className={`figures py-3 text-right font-semibold ${
                      isLowAttendance(s.percentage, s.total) ? "text-margin" : ""
                    }`}
                  >
                    {formatPercent(s.percentage)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-muted">
            Attended counts present and late days. Leave and absent days do not. A percentage turns red below 75% once
            there are at least 5 days of attendance.
          </p>
        </div>
      )}
    </div>
  );
}
