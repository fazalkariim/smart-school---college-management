"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FormError } from "@/components/ui/FormError";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyNotice, ErrorNotice, RowsSkeleton } from "@/components/ui/States";
import { ATTENDANCE, ATTENDANCE_STATUSES, sheetHref } from "@/lib/attendance-meta";
import { formatClock, formatDay, todayInSchool } from "@/lib/dates";
import { useSaveAttendance } from "@/lib/mutations";
import { useAttendanceSheet } from "@/lib/queries";
import type { AttendanceStatus, SheetStudent } from "@/lib/types";
import { useUnsavedGuard } from "@/lib/unsaved";
import { AttendanceHistorySheet } from "./AttendanceHistorySheet";
import type { HistoryTarget } from "./AttendanceHistorySheet";
import { DateBar, useDayParam } from "./DateBar";
import { SectionAttendanceSummary } from "./SectionAttendanceSummary";

// Jis bachay ko teacher ne is screen par badla. Baqi sab server ki value rehti hai.
interface Edit {
  status: AttendanceStatus;
  note: string;
}

type Tab = "mark" | "summary";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// Radio buttons: arrow keys, Tab aur screen reader ka kaam browser khud sambhalta hai.
function StatusPicker({
  name,
  label,
  value,
  onPick,
}: {
  name: string;
  label: string;
  value: AttendanceStatus | null;
  onPick: (status: AttendanceStatus) => void;
}) {
  return (
    <div role="radiogroup" aria-label={`Attendance for ${label}`} className="flex w-full overflow-hidden rounded-md border border-rule sm:w-auto">
      {ATTENDANCE_STATUSES.map((status, i) => (
        <label key={status} className="relative flex-1 sm:flex-none">
          <input
            type="radio"
            name={name}
            value={status}
            checked={value === status}
            onChange={() => onPick(status)}
            className="peer sr-only"
          />
          <span
            className={`flex min-h-11 cursor-pointer items-center justify-center border-rule bg-white px-2 text-sm font-semibold text-ink transition-colors peer-[:not(:checked)]:hover:bg-brand-wash peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-brand sm:min-w-[4.5rem] sm:px-3 ${
              i > 0 ? "border-l" : ""
            } ${ATTENDANCE[status].picked}`}
          >
            {ATTENDANCE[status].label}
          </span>
        </label>
      ))}
    </div>
  );
}

function SheetBody({ sectionId, date }: { sectionId: string; date: string }) {
  const router = useRouter();
  const today = todayInSchool();
  const { data: sheet, error, isPending, refetch } = useAttendanceSheet(sectionId, date);
  const save = useSaveAttendance();
  const [tab, setTab] = useState<Tab>("mark");
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<HistoryTarget | null>(null);
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);

  const valueOf = (s: SheetStudent): { status: AttendanceStatus | null; note: string } =>
    edits[s.studentId] ?? { status: s.status, note: s.note ?? "" };

  const students = sheet?.students ?? [];
  const changed = students.filter((s) => {
    const e = edits[s.studentId];
    return e !== undefined && (e.status !== s.status || e.note.trim() !== (s.note ?? ""));
  });
  const dirty = changed.length > 0;
  useUnsavedGuard(dirty);

  const tally = { PRESENT: 0, ABSENT: 0, LATE: 0, LEAVE: 0 } satisfies Record<AttendanceStatus, number>;
  let unmarked = 0;
  for (const s of students) {
    const v = valueOf(s).status;
    if (v) tally[v] += 1;
    else unmarked += 1;
  }

  const base = today === date ? "/attendance" : `/attendance?date=${date}`;
  const leave = (go: () => void) => (dirty ? setPendingLeave(() => go) : go());
  const goToDate = (next: string) => leave(() => router.replace(sheetHref(sectionId, next)));

  function pick(s: SheetStudent, status: AttendanceStatus) {
    const note = status === "PRESENT" ? "" : valueOf(s).note;
    setSaved(false);
    setEdits((prev) => ({ ...prev, [s.studentId]: { status, note } }));
  }

  function writeNote(s: SheetStudent, note: string) {
    const status = valueOf(s).status;
    if (!status) return;
    setSaved(false);
    setEdits((prev) => ({ ...prev, [s.studentId]: { status, note } }));
  }

  function markRestPresent() {
    setSaved(false);
    setEdits((prev) => {
      const next = { ...prev };
      for (const s of students) {
        if (!(prev[s.studentId]?.status ?? s.status)) next[s.studentId] = { status: "PRESENT", note: "" };
      }
      return next;
    });
  }

  function handleSave() {
    const entries = changed.map((s) => ({
      studentId: s.studentId,
      status: edits[s.studentId].status,
      note: edits[s.studentId].note.trim() || null,
    }));
    save.mutate(
      { sectionId, date, entries },
      {
        onSuccess: () => {
          setEdits({});
          setSaved(true);
        },
      },
    );
  }

  const title = sheet ? `${sheet.section.className}, section ${sheet.section.name}` : "Attendance";
  const statusText = dirty
    ? `${plural(changed.length, "change", "changes")} not saved yet.`
    : saved
      ? "Saved. This day is up to date."
      : sheet?.markedBy
        ? `Last saved by ${sheet.markedBy.fullName} at ${formatClock(sheet.markedBy.at)}.`
        : "Nothing saved for this day yet.";

  return (
    <>
      <p className="mb-2">
        <Link
          href={base}
          onClick={(e) => {
            if (dirty) {
              e.preventDefault();
              setPendingLeave(() => () => router.push(base));
            }
          }}
          className="text-sm font-semibold text-brand underline underline-offset-2"
        >
          All sections
        </Link>
      </p>
      <PageHeader
        title={title}
        description={tab === "mark" ? `Attendance for ${formatDay(date)}.` : "How often each student attended."}
        actions={tab === "mark" ? <DateBar date={date} onChange={goToDate} /> : undefined}
      />

      <div role="group" aria-label="View" className="mb-5 flex flex-wrap gap-2">
        {(
          [
            { value: "mark", label: "Take attendance" },
            { value: "summary", label: "Summary" },
          ] as const
        ).map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={tab === t.value}
            onClick={() => setTab(t.value)}
            className={`min-h-9 rounded-full border px-4 text-sm font-semibold transition-colors ${
              tab === t.value ? "border-brand bg-brand text-white" : "border-rule bg-sheet text-ink hover:bg-brand-wash"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "summary" ? (
        <SectionAttendanceSummary sectionId={sectionId} onOpenStudent={setHistory} />
      ) : error && !sheet ? (
        <ErrorNotice what="this attendance sheet" error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <RowsSkeleton rows={8} />
      ) : students.length === 0 ? (
        <EmptyNotice>No active students are in this section yet.</EmptyNotice>
      ) : (
        <div className="max-w-4xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Button variant="secondary" onClick={markRestPresent} disabled={unmarked === 0}>
              {unmarked === students.length ? "Mark all present" : "Mark the rest present"}
            </Button>
            <p className="figures text-sm text-muted" aria-label="Count so far">
              Present {tally.PRESENT}, absent {tally.ABSENT}, late {tally.LATE}, leave {tally.LEAVE}, not marked {unmarked}
            </p>
          </div>

          <ul className="divide-y divide-rule border-t-2 border-ink/70">
            {students.map((s) => {
              const v = valueOf(s);
              return (
                <li key={s.studentId} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setHistory({ id: s.studentId, fullName: s.fullName, admissionNo: s.admissionNo })}
                        className="text-left font-semibold underline-offset-2 hover:text-brand hover:underline"
                      >
                        {s.fullName}
                      </button>
                      <p className="figures text-sm text-muted">{s.admissionNo}</p>
                    </div>
                    <StatusPicker name={`att-${s.studentId}`} label={s.fullName} value={v.status} onPick={(st) => pick(s, st)} />
                  </div>
                  {v.status && v.status !== "PRESENT" ? (
                    <input
                      type="text"
                      aria-label={`Note for ${s.fullName}`}
                      placeholder="Reason (optional)"
                      maxLength={200}
                      value={v.note}
                      onChange={(e) => writeNote(s, e.target.value)}
                      className="mt-2 min-h-10 w-full max-w-md rounded-md border border-rule bg-white px-3 text-sm placeholder:text-muted/70 hover:border-muted"
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>

          <div className="sticky bottom-0 z-10 border-t-2 border-ink/70 bg-sheet py-3">
            {save.error ? (
              <div className="mb-3">
                <FormError error={save.error} />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="status" aria-live="polite">
                <p className={dirty ? "font-semibold text-ink" : "text-muted"}>{statusText}</p>
                {unmarked > 0 ? (
                  <p className="text-sm text-muted">{plural(unmarked, "student isn’t", "students aren’t")} marked yet.</p>
                ) : null}
              </div>
              <Button onClick={handleSave} disabled={!dirty} loading={save.isPending}>
                Save attendance
              </Button>
            </div>
          </div>
        </div>
      )}

      <AttendanceHistorySheet student={history} onClose={() => setHistory(null)} />

      <ConfirmDialog
        open={pendingLeave !== null}
        title="Leave without saving?"
        confirmLabel="Discard changes"
        danger
        onCancel={() => setPendingLeave(null)}
        onConfirm={() => {
          const go = pendingLeave;
          setPendingLeave(null);
          setEdits({});
          go?.();
        }}
      >
        <p>
          {plural(changed.length, "change", "changes")} on this sheet {changed.length === 1 ? "hasn’t" : "haven’t"} been
          saved. If you leave now, {changed.length === 1 ? "it" : "they"} will be lost.
        </p>
      </ConfirmDialog>
    </>
  );
}

export function AttendanceSheetView() {
  const sectionId = useSearchParams().get("section");
  const date = useDayParam();
  if (!sectionId) {
    return (
      <>
        <PageHeader title="Attendance" />
        <EmptyNotice>
          Choose a section first.{" "}
          <Link href="/attendance" className="font-semibold text-brand underline underline-offset-2">
            See all sections
          </Link>
        </EmptyNotice>
      </>
    );
  }
  // Din ya section badalne par naya sheet, naye edits
  return <SheetBody key={`${sectionId}:${date}`} sectionId={sectionId} date={date} />;
}
