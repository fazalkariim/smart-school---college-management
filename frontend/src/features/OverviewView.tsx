"use client";

import { Meter } from "@/components/ui/Meter";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyNotice, ErrorNotice } from "@/components/ui/States";
import { useAuth } from "@/lib/auth";
import { firstName, formatNumber } from "@/lib/format";
import { useAttendanceOverview, useCapacity, useClasses, useUserCount } from "@/lib/queries";
import { todayInSchool } from "@/lib/dates";

function Section({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`mb-10 ${className}`}>
      <h2 className="mb-3 font-display text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function CountRow({ label, count }: { label: string; count: number | undefined }) {
  return (
    <div className="flex items-baseline justify-between border-b border-rule py-3">
      <dt>{label}</dt>
      <dd className="figures font-semibold">{count === undefined ? "–" : formatNumber(count)}</dd>
    </div>
  );
}

export function OverviewView() {
  const { state } = useAuth();
  const name = state.status === "authenticated" ? firstName(state.user.fullName) : "";
  const capacity = useCapacity();
  const classes = useClasses();
  const teachers = useUserCount("TEACHER");
  const parents = useUserCount("PARENT");
  const attendance = useAttendanceOverview(todayInSchool());

  return (
    <>
      <PageHeader title="Overview" description={name ? `Welcome back, ${name}.` : undefined} />

      <Section title="Student seats" className="max-w-3xl">
        {capacity.error ? (
          <ErrorNotice what="seat usage" error={capacity.error} onRetry={() => void capacity.refetch()} />
        ) : capacity.data ? (
          <>
            <p className="figures font-display text-2xl font-semibold">
              {formatNumber(capacity.data.used)} of {formatNumber(capacity.data.limit)} seats in use
            </p>
            <div className="mt-3">
              <Meter value={capacity.data.used} max={capacity.data.limit} label="Student seats in use" />
            </div>
            <p className="mt-2 text-muted">
              {capacity.data.remaining === 0
                ? "Your school is full. Contact AB AYBIL EDU to raise the student limit."
                : capacity.data.remaining <= Math.ceil(capacity.data.limit * 0.1)
                  ? `Only ${formatNumber(capacity.data.remaining)} ${capacity.data.remaining === 1 ? "seat" : "seats"} left. Contact AB AYBIL EDU to raise the student limit.`
                  : `${formatNumber(capacity.data.remaining)} seats left.`}
            </p>
          </>
        ) : (
          <div className="h-16 animate-pulse rounded bg-rule/50" role="status" aria-label="Loading seats" />
        )}
      </Section>

      <Section title="Attendance today" className="max-w-3xl">
        {attendance.error && !attendance.data ? (
          <ErrorNotice what="today’s attendance" error={attendance.error} onRetry={() => void attendance.refetch()} />
        ) : attendance.data ? (
          attendance.data.totals.sections === 0 ? (
            <EmptyNotice>Attendance starts once you have classes with sections and students.</EmptyNotice>
          ) : (
            <>
              <p className="figures font-display text-2xl font-semibold">
                {attendance.data.totals.sectionsMarked} of {attendance.data.totals.sections}{" "}
                {attendance.data.totals.sections === 1 ? "section" : "sections"} done
              </p>
              <p className="figures mt-1 text-muted">
                {formatNumber(attendance.data.totals.present)} present, {formatNumber(attendance.data.totals.absent)} absent,{" "}
                {formatNumber(attendance.data.totals.late)} late, {formatNumber(attendance.data.totals.leave)} on leave.
              </p>
              <p className="mt-3">
                <Link href="/attendance" className="font-semibold text-brand underline underline-offset-2">
                  Open attendance
                </Link>
              </p>
            </>
          )
        ) : (
          <div className="h-16 animate-pulse rounded bg-rule/50" role="status" aria-label="Loading attendance" />
        )}
      </Section>

      <div className="grid max-w-4xl gap-x-14 lg:grid-cols-2">
        <Section title="People">
          <dl className="border-t-2 border-ink/70">
            <CountRow label="Teachers" count={teachers.data} />
            <CountRow label="Parents" count={parents.data} />
          </dl>
          <p className="mt-3">
            <Link href="/people" className="font-semibold text-brand underline underline-offset-2">
              Manage accounts
            </Link>
          </p>
        </Section>

        <Section title="Classes">
          {classes.error ? (
            <ErrorNotice what="classes" error={classes.error} onRetry={() => void classes.refetch()} />
          ) : classes.data ? (
            classes.data.length === 0 ? (
              <EmptyNotice>
                No classes have been set up yet.{" "}
                <Link href="/classes" className="font-semibold text-brand underline underline-offset-2">
                  Add your first class
                </Link>
              </EmptyNotice>
            ) : (
              <>
                <ul className="divide-y divide-rule border-y-2 border-t-ink/70 border-b-rule">
                  {classes.data.map((c) => (
                    <li key={c.id} className="py-3 font-medium">
                      {c.name}
                    </li>
                  ))}
                </ul>
                <p className="mt-3">
                  <Link href="/classes" className="font-semibold text-brand underline underline-offset-2">
                    Manage classes
                  </Link>
                </p>
              </>
            )
          ) : (
            <div className="h-24 animate-pulse rounded bg-rule/50" role="status" aria-label="Loading classes" />
          )}
        </Section>
      </div>
    </>
  );
}
