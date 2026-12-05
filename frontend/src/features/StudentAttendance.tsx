"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyNotice, ErrorNotice, RowsSkeleton } from "@/components/ui/States";
import { ATTENDANCE, formatPercent, isLowAttendance } from "@/lib/attendance-meta";
import { addDays, dayOfMonth, eachDay, formatDay, todayInSchool } from "@/lib/dates";
import { useStudentAttendance } from "@/lib/queries";
import type { AttendanceRecordRow, AttendanceSummaryCounts } from "@/lib/types";

const PERIODS = [30, 90] as const;
type Period = (typeof PERIODS)[number];
const PREVIEW = 10;

const rangeOf = (days: number) => {
  const today = todayInSchool();
  return { from: addDays(today, -(days - 1)), to: today };
};

// Register ki tarah ek khana har din ka: rang aur harf mark ka, khali khana = us din attendance nahi li gayi.
function RegisterStrip({ from, to, records }: { from: string; to: string; records: AttendanceRecordRow[] }) {
  const byDate = new Map(records.map((r) => [r.date, r]));
  return (
    <div aria-hidden>
      <ol className="flex flex-wrap gap-1">
        {eachDay(from, to).map((d) => {
          const r = byDate.get(d);
          return (
            <li
              key={d}
              title={`${formatDay(d)}${r ? `: ${ATTENDANCE[r.status].label}` : ""}`}
              className={`figures grid size-7 place-items-center rounded border text-[0.7rem] font-semibold ${
                r ? ATTENDANCE[r.status].cell : "border-rule text-muted/70"
              }`}
            >
              {r ? ATTENDANCE[r.status].mark : dayOfMonth(d)}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs text-muted">
        P present, A absent, L late, Lv leave. A plain day number means attendance wasn’t taken that day.
      </p>
    </div>
  );
}

function Counts({ summary }: { summary: AttendanceSummaryCounts }) {
  const items = [
    { label: "Present", value: summary.present },
    { label: "Late", value: summary.late },
    { label: "Absent", value: summary.absent },
    { label: "Leave", value: summary.leave },
  ];
  return (
    <dl className="grid grid-cols-4 gap-3 border-y border-rule py-3">
      {items.map((i) => (
        <div key={i.label}>
          <dt className="text-sm text-muted">{i.label}</dt>
          <dd className="figures font-display text-2xl font-semibold">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Ek bachay ki hazri: percentage, ginti, register strip aur din-ba-din list. Parent aur staff dono yahi dekhte hain.
export function StudentAttendanceReport({ studentId }: { studentId: string }) {
  const [period, setPeriod] = useState<Period>(30);
  const [showAll, setShowAll] = useState(false);
  const range = rangeOf(period);
  const { data, error, isPending, refetch } = useStudentAttendance(studentId, range);

  return (
    <div className="space-y-5">
      <div role="group" aria-label="Period" className="flex gap-2">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={period === p}
            onClick={() => {
              setPeriod(p);
              setShowAll(false);
            }}
            className={`min-h-9 rounded-full border px-4 text-sm font-semibold transition-colors ${
              period === p ? "border-brand bg-brand text-white" : "border-rule bg-sheet text-ink hover:bg-brand-wash"
            }`}
          >
            Last {p} days
          </button>
        ))}
      </div>

      {error && !data ? (
        <ErrorNotice what="attendance" error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <RowsSkeleton rows={3} />
      ) : data.summary.total === 0 ? (
        <EmptyNotice>No attendance has been taken for this student in the last {period} days.</EmptyNotice>
      ) : (
        <>
          <div>
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span
                className={`figures font-display text-4xl font-semibold ${
                  isLowAttendance(data.summary.percentage, data.summary.total) ? "text-margin" : ""
                }`}
              >
                {formatPercent(data.summary.percentage)}
              </span>
              <span className="text-muted">
                attended, over {data.summary.total} {data.summary.total === 1 ? "day" : "days"} of attendance
              </span>
            </p>
            <p className="mt-1 text-sm text-muted">Late counts as attended. Leave and absent do not.</p>
          </div>
          <Counts summary={data.summary} />
          <RegisterStrip from={data.from} to={data.to} records={data.records} />

          <div>
            <h3 className="mb-2 font-display text-lg font-semibold">Day by day</h3>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b-2 border-ink/70 text-sm text-muted">
                  <th scope="col" className="py-2 pr-4 font-semibold">Day</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Status</th>
                  <th scope="col" className="py-2 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {(showAll ? data.records : data.records.slice(0, PREVIEW)).map((r) => (
                  <tr key={r.date}>
                    <td className="figures py-2.5 pr-4">{formatDay(r.date, "short")}</td>
                    <td className="py-2.5 pr-4">
                      <Badge tone={ATTENDANCE[r.status].tone}>{ATTENDANCE[r.status].label}</Badge>
                    </td>
                    <td className="py-2.5 text-muted">{r.note ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.records.length > PREVIEW ? (
              <Button variant="quiet" onClick={() => setShowAll((v) => !v)} className="mt-2 px-0!">
                {showAll ? "Show fewer days" : `Show all ${data.records.length} days`}
              </Button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

// "Today: Present" jaisa chhota nishan. Report ki 30-din wali query ka cache hi use hota hai.
export function TodayBadge({ studentId }: { studentId: string }) {
  const range = rangeOf(30);
  const { data } = useStudentAttendance(studentId, range);
  if (!data) return null;
  const today = data.records.find((r) => r.date === range.to);
  return today ? (
    <Badge tone={ATTENDANCE[today.status].tone}>Today: {ATTENDANCE[today.status].label}</Badge>
  ) : (
    <Badge>Today: not taken yet</Badge>
  );
}
