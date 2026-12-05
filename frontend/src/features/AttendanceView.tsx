"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyNotice, ErrorNotice, RowsSkeleton } from "@/components/ui/States";
import { DAY_STATE, sheetHref } from "@/lib/attendance-meta";
import { useAuth } from "@/lib/auth";
import { formatDay, todayInSchool } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import { useAttendanceOverview } from "@/lib/queries";
import { DateBar, useDayParam } from "./DateBar";

// "1 present, 2 absent": sirf wohi jo hue
function resultText(s: { present: number; absent: number; late: number; leave: number }): string {
  return [
    s.present ? `${s.present} present` : "",
    s.absent ? `${s.absent} absent` : "",
    s.late ? `${s.late} late` : "",
    s.leave ? `${s.leave} on leave` : "",
  ]
    .filter(Boolean)
    .join(", ");
}

function Tally({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="figures font-display text-2xl font-semibold">{formatNumber(value)}</dd>
    </div>
  );
}

export function AttendanceView() {
  const { state } = useAuth();
  const role = state.status === "authenticated" ? state.user.role : null;
  const router = useRouter();
  const date = useDayParam();
  const today = todayInSchool();
  const { data, error, isPending, isFetching, refetch } = useAttendanceOverview(date);

  const setDate = (next: string) => router.replace(next === today ? "/attendance" : `/attendance?date=${next}`);
  const dayLabel = date === today ? "today" : formatDay(date);

  return (
    <>
      <PageHeader
        title="Attendance"
        description={
          role === "TEACHER"
            ? `Your sections for ${dayLabel}. Choose one to take attendance.`
            : `Which sections have taken attendance ${dayLabel}.`
        }
        actions={<DateBar date={date} onChange={setDate} />}
      />

      {error && !data ? (
        <ErrorNotice what="attendance" error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <RowsSkeleton rows={4} />
      ) : data.sections.length === 0 ? (
        <EmptyNotice>
          {role === "TEACHER" ? (
            "You aren’t a class teacher or subject teacher in any section yet. Ask your principal to add you to one."
          ) : (
            <>
              No sections yet. Set up classes and sections under{" "}
              <Link href="/classes" className="font-semibold text-brand underline underline-offset-2">
                Classes
              </Link>{" "}
              first.
            </>
          )}
        </EmptyNotice>
      ) : (
        <div className={isFetching ? "opacity-70 transition-opacity" : "transition-opacity"}>
          <section aria-label={`Totals for ${dayLabel}`} className="mb-8 max-w-3xl">
            <p className="figures font-display text-2xl font-semibold">
              {data.totals.sectionsMarked} of {data.totals.sections} {data.totals.sections === 1 ? "section" : "sections"} done
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-4 border-y-2 border-ink/70 py-3 sm:grid-cols-4">
              <Tally label="Present" value={data.totals.present} />
              <Tally label="Absent" value={data.totals.absent} />
              <Tally label="Late" value={data.totals.late} />
              <Tally label="Leave" value={data.totals.leave} />
            </dl>
            <p className="mt-2 text-sm text-muted">
              {formatNumber(data.totals.marked)} of {formatNumber(data.totals.students)} students marked.
            </p>
          </section>

          <table className="w-full text-left">
            <caption className="sr-only">Sections and their attendance for {dayLabel}</caption>
            <thead>
              <tr className="border-b-2 border-ink/70 text-sm text-muted">
                <th scope="col" className="py-2 pr-4 font-semibold">Section</th>
                <th scope="col" className="hidden py-2 pr-4 font-semibold md:table-cell">Marked</th>
                <th scope="col" className="hidden py-2 pr-4 font-semibold lg:table-cell">So far</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Status</th>
                <th scope="col" className="py-2 text-right font-semibold"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {data.sections.map((s) => {
                const meta = DAY_STATE[s.state];
                const href = sheetHref(s.sectionId, date);
                return (
                  <tr key={s.sectionId}>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold">
                        {s.className}, section {s.sectionName}
                      </p>
                      <p className="text-sm text-muted">
                        {s.classTeacher ? `Class teacher: ${s.classTeacher}` : "No class teacher"}
                      </p>
                      <p className="figures text-sm text-muted md:hidden">
                        {s.marked} of {s.students} marked
                      </p>
                    </td>
                    <td className="figures hidden py-3.5 pr-4 md:table-cell">
                      {s.marked} of {s.students}
                    </td>
                    <td className="figures hidden py-3.5 pr-4 text-muted lg:table-cell">
                      {resultText(s) || "–"}
                    </td>
                    <td className="py-3.5 pr-4">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </td>
                    <td className="py-3.5 text-right">
                      <Link
                        href={href}
                        className="font-semibold text-brand underline underline-offset-2"
                        aria-label={`${meta.action}, ${s.className} section ${s.sectionName}`}
                      >
                        {meta.action}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
