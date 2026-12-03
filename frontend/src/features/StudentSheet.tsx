"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dialog } from "@/components/ui/Dialog";
import { FormError } from "@/components/ui/FormError";
import { Select } from "@/components/ui/Select";
import { ErrorNotice } from "@/components/ui/States";
import {
  useAssignSection,
  useDeleteStudent,
  useLinkParent,
  useSetStudentStatus,
  useUnlinkParent,
  useUpdateStudent,
} from "@/lib/mutations";
import { useStudent } from "@/lib/queries";
import type { ParentRelation, StudentDetail, StudentStatus } from "@/lib/types";
import { ParentSelect } from "./ParentSelect";
import { SectionSelect } from "./SectionSelect";
import { RELATION_LABEL, StudentForm, toChanges, valuesOf } from "./StudentForm";
import { STUDENT_STATUS, placement } from "@/lib/student-meta";

const GENDER_LABEL = { MALE: "Male", FEMALE: "Female", OTHER: "Other" } as const;

function formatDate(iso: string | null): string {
  if (!iso) return "Not recorded";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function Block({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-rule py-5 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-3 border-b border-rule/70 py-2 last:border-b-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function DetailsBlock({ student, onNotice }: { student: StudentDetail; onNotice: (m: string) => void }) {
  const [editing, setEditing] = useState(false);
  const update = useUpdateStudent();

  if (editing) {
    return (
      <Block title="Details">
        <StudentForm
          mode="edit"
          initial={valuesOf(student)}
          submitLabel="Save details"
          busy={update.isPending}
          error={update.error}
          onCancel={() => {
            update.reset();
            setEditing(false);
          }}
          onSubmit={(r) =>
            update.mutate(
              { id: student.id, body: toChanges(r.values) },
              {
                onSuccess: (s) => {
                  setEditing(false);
                  onNotice(`Saved ${s.fullName}’s details.`);
                },
              },
            )
          }
        />
      </Block>
    );
  }

  return (
    <Block
      title="Details"
      action={
        <Button variant="quiet" onClick={() => setEditing(true)}>
          Edit details
        </Button>
      }
    >
      <dl>
        <Detail label="Father">{student.fatherName ?? "Not recorded"}</Detail>
        <Detail label="Gender">{GENDER_LABEL[student.gender]}</Detail>
        <Detail label="Date of birth">{formatDate(student.dateOfBirth)}</Detail>
        <Detail label="Admitted on">{formatDate(student.admissionDate)}</Detail>
        <Detail label="Phone">{student.phone ?? "Not recorded"}</Detail>
        <Detail label="Address">{student.address ?? "Not recorded"}</Detail>
      </dl>
    </Block>
  );
}

function ClassBlock({ student, onNotice }: { student: StudentDetail; onNotice: (m: string) => void }) {
  const assign = useAssignSection();
  const [picked, setPicked] = useState<string | null>(null);
  const value = picked ?? student.sectionId ?? "";
  const dirty = value !== (student.sectionId ?? "");

  return (
    <Block title="Class">
      <p className="mb-3">{placement(student.className, student.sectionName)}</p>
      {student.status !== "ACTIVE" ? (
        <p className="text-sm text-muted">Only active students can be placed in a section. Re-admit the student first.</p>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            assign.mutate(
              { id: student.id, sectionId: value || null },
              {
                onSuccess: () => {
                  setPicked(null);
                  onNotice(value ? `Placed ${student.fullName} in a new section.` : `Removed ${student.fullName} from their section.`);
                },
              },
            );
          }}
        >
          <SectionSelect
            label="Section"
            value={value}
            currentSectionId={student.sectionId}
            onChange={(id) => {
              assign.reset();
              setPicked(id);
            }}
          />
          <FormError error={assign.error} />
          <Button type="submit" variant="secondary" loading={assign.isPending} disabled={!dirty}>
            Save class
          </Button>
        </form>
      )}
    </Block>
  );
}

function ParentsBlock({ student, onNotice }: { student: StudentDetail; onNotice: (m: string) => void }) {
  const link = useLinkParent();
  const unlink = useUnlinkParent();
  const [userId, setUserId] = useState("");
  const [relation, setRelation] = useState<ParentRelation>("FATHER");

  return (
    <Block title="Parents">
      {student.parents.length === 0 ? (
        <p className="mb-4 text-muted">No parent account is linked yet. A parent sees only the children linked to them.</p>
      ) : (
        <ul className="mb-4 divide-y divide-rule border-y border-rule">
          {student.parents.map((p) => (
            <li key={p.userId} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-semibold">
                  {p.fullName} <span className="font-normal text-muted">({RELATION_LABEL[p.relation]})</span>
                </p>
                <p className="truncate text-sm text-muted">{p.email}</p>
                {!p.isActive ? <Badge tone="warn">Account off</Badge> : null}
              </div>
              <Button
                variant="secondary"
                loading={unlink.isPending && unlink.variables?.userId === p.userId}
                onClick={() =>
                  unlink.mutate(
                    { id: student.id, userId: p.userId },
                    { onSuccess: () => onNotice(`Unlinked ${p.fullName} from ${student.fullName}.`) },
                  )
                }
                aria-label={`Unlink ${p.fullName}`}
              >
                Unlink
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          link.mutate(
            { id: student.id, userId, relation },
            {
              onSuccess: () => {
                setUserId("");
                onNotice(`Linked a parent to ${student.fullName}.`);
              },
            },
          );
        }}
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
          <ParentSelect
            label="Link a parent account"
            value={userId}
            onChange={(id) => {
              link.reset();
              setUserId(id);
            }}
            exclude={student.parents.map((p) => p.userId)}
            emptyLabel="Choose a parent…"
          />
          <Select label="Relation" value={relation} onChange={(e) => setRelation(e.target.value as ParentRelation)}>
            {(Object.keys(RELATION_LABEL) as ParentRelation[]).map((r) => (
              <option key={r} value={r}>
                {RELATION_LABEL[r]}
              </option>
            ))}
          </Select>
        </div>
        <FormError error={link.error ?? unlink.error} />
        <Button type="submit" variant="secondary" loading={link.isPending} disabled={!userId}>
          Link parent
        </Button>
      </form>
    </Block>
  );
}

const LEAVE_COPY: Record<Exclude<StudentStatus, "ACTIVE">, { action: string; confirm: string }> = {
  LEFT: { action: "Mark as left", confirm: "left the school" },
  GRADUATED: { action: "Mark as graduated", confirm: "graduated" },
};

function StatusBlock({ student, onNotice }: { student: StudentDetail; onNotice: (m: string) => void }) {
  const setStatus = useSetStudentStatus();
  const [pending, setPending] = useState<Exclude<StudentStatus, "ACTIVE"> | null>(null);

  function change(status: StudentStatus, message: string) {
    setStatus.mutate(
      { id: student.id, status },
      {
        onSuccess: () => {
          setPending(null);
          onNotice(message);
        },
      },
    );
  }

  return (
    <Block title="Status">
      <p className="mb-3">
        <Badge tone={STUDENT_STATUS[student.status].tone}>{STUDENT_STATUS[student.status].label}</Badge>
      </p>
      {student.status === "ACTIVE" ? (
        <div className="flex flex-wrap gap-3">
          {(Object.keys(LEAVE_COPY) as (keyof typeof LEAVE_COPY)[]).map((s) => (
            <Button
              key={s}
              variant="secondary"
              onClick={() => {
                setStatus.reset();
                setPending(s);
              }}
            >
              {LEAVE_COPY[s].action}
            </Button>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <FormError error={setStatus.error} />
          <Button
            variant="secondary"
            loading={setStatus.isPending}
            onClick={() => change("ACTIVE", `${student.fullName} is an active student again.`)}
          >
            Re-admit as active
          </Button>
          <p className="text-sm text-muted">Re-admitting uses one of your school’s seats.</p>
        </div>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending ? LEAVE_COPY[pending].action : ""}
        confirmLabel={pending ? LEAVE_COPY[pending].action : "Confirm"}
        busy={setStatus.isPending}
        error={setStatus.error}
        onCancel={() => setPending(null)}
        onConfirm={() =>
          pending && change(pending, `${student.fullName} is marked as ${pending === "LEFT" ? "left" : "graduated"}.`)
        }
      >
        <p>
          Confirm that {student.fullName} has {pending ? LEAVE_COPY[pending].confirm : ""}. They will be taken out of their
          section and stop using a seat. You can re-admit them later.
        </p>
      </ConfirmDialog>
    </Block>
  );
}

function RemoveBlock({ student, onRemoved }: { student: StudentDetail; onRemoved: (m: string) => void }) {
  const remove = useDeleteStudent();
  const [asking, setAsking] = useState(false);

  return (
    <Block title="Remove record">
      <p className="mb-3 text-muted">
        Use this only for a record entered by mistake. To keep the history of a student who left, mark them as left instead.
      </p>
      <Button
        variant="secondary"
        className="border-margin/50 text-margin hover:bg-margin-wash"
        onClick={() => {
          remove.reset();
          setAsking(true);
        }}
      >
        Remove record
      </Button>
      <ConfirmDialog
        open={asking}
        title="Remove this record?"
        confirmLabel="Remove record"
        danger
        busy={remove.isPending}
        error={remove.error}
        onCancel={() => setAsking(false)}
        onConfirm={() =>
          remove.mutate(student.id, {
            onSuccess: () => {
              setAsking(false);
              onRemoved(`Removed ${student.fullName} (${student.admissionNo}).`);
            },
          })
        }
      >
        <p>
          {student.fullName} ({student.admissionNo}) will disappear from your lists and free up their seat.
        </p>
      </ConfirmDialog>
    </Block>
  );
}

function Record({ student, onClose, onNotice }: { student: StudentDetail; onClose: () => void; onNotice: (m: string) => void }) {
  return (
    <>
      <DetailsBlock student={student} onNotice={onNotice} />
      <ClassBlock student={student} onNotice={onNotice} />
      <ParentsBlock student={student} onNotice={onNotice} />
      <StatusBlock student={student} onNotice={onNotice} />
      <RemoveBlock
        student={student}
        onRemoved={(m) => {
          onNotice(m);
          onClose();
        }}
      />
    </>
  );
}

export function StudentSheet({
  studentId,
  onClose,
  onNotice,
}: {
  studentId: string | null;
  onClose: () => void;
  onNotice: (message: string) => void;
}) {
  const query = useStudent(studentId);
  const student = query.data;

  return (
    <Dialog
      open={studentId !== null}
      onClose={onClose}
      variant="sheet"
      title={student?.fullName ?? "Student"}
      description={student ? `Admission no. ${student.admissionNo}` : undefined}
    >
      {query.error && !student ? (
        <ErrorNotice what="this student" error={query.error} onRetry={() => void query.refetch()} />
      ) : student ? (
        <Record key={student.id} student={student} onClose={onClose} onNotice={onNotice} />
      ) : (
        <div role="status" aria-label="Loading student" className="space-y-3">
          <div className="h-5 w-2/3 animate-pulse rounded bg-rule/60" />
          <div className="h-5 w-1/2 animate-pulse rounded bg-rule/50" />
          <div className="h-5 w-3/5 animate-pulse rounded bg-rule/60" />
        </div>
      )}
    </Dialog>
  );
}
