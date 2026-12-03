"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dialog } from "@/components/ui/Dialog";
import { Meter } from "@/components/ui/Meter";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyNotice, ErrorNotice, RowsSkeleton } from "@/components/ui/States";
import { formatNumber } from "@/lib/format";
import { useDeleteClass, useDeleteSection } from "@/lib/mutations";
import { useClassSections, useClasses } from "@/lib/queries";
import type { ClassRow, SectionRow } from "@/lib/types";
import { ClassForm, SectionForm } from "./ClassForms";
import { Notice } from "./Notice";

type Editing =
  | { kind: "class"; cls?: ClassRow }
  | { kind: "section"; cls: ClassRow; section?: SectionRow };

type Removing = { kind: "class"; cls: ClassRow } | { kind: "section"; cls: ClassRow; section: SectionRow };

function SectionRows({
  cls,
  onEdit,
  onRemove,
}: {
  cls: ClassRow;
  onEdit: (section: SectionRow) => void;
  onRemove: (section: SectionRow) => void;
}) {
  const sections = useClassSections(cls.id);

  if (sections.error && !sections.data) {
    return <ErrorNotice what={`sections of ${cls.name}`} error={sections.error} onRetry={() => void sections.refetch()} />;
  }
  if (!sections.data) return <RowsSkeleton rows={2} />;
  if (sections.data.length === 0) return <p className="py-3 text-muted">No sections yet.</p>;

  return (
    <table className="w-full text-left">
      <thead>
        <tr className="border-b border-ink/40 text-sm text-muted">
          <th scope="col" className="py-2 pr-4 font-semibold">Section</th>
          <th scope="col" className="hidden py-2 pr-4 font-semibold md:table-cell">Class teacher</th>
          <th scope="col" className="py-2 pr-4 font-semibold">Students</th>
          <th scope="col" className="py-2 text-right font-semibold"><span className="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody className="divide-y divide-rule">
        {sections.data.map((s) => (
          <tr key={s.id}>
            <td className="py-3 pr-4 align-top">
              <p className="font-semibold">Section {s.name}</p>
              <p className="text-sm text-muted md:hidden">{s.classTeacherName ?? "No class teacher"}</p>
            </td>
            <td className="hidden py-3 pr-4 align-top text-muted md:table-cell">{s.classTeacherName ?? "Not assigned"}</td>
            <td className="py-3 pr-4 align-top">
              <p className="figures">
                {formatNumber(s.studentCount)} of {formatNumber(s.capacity)}
              </p>
              <div className="mt-1 w-24">
                <Meter value={s.studentCount} max={s.capacity} label={`Section ${s.name} seats in use`} />
              </div>
            </td>
            <td className="py-2 text-right align-top">
              <div className="flex flex-wrap justify-end gap-1">
                <Button variant="quiet" onClick={() => onEdit(s)} aria-label={`Edit section ${s.name} of ${cls.name}`}>
                  Edit
                </Button>
                <Button variant="quiet" onClick={() => onRemove(s)} aria-label={`Delete section ${s.name} of ${cls.name}`}>
                  Delete
                </Button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ClassesView() {
  const classes = useClasses();
  const deleteClass = useDeleteClass();
  const deleteSection = useDeleteSection();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<Removing | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const list = classes.data ?? [];
  const nextOrder = list.length === 0 ? 1 : Math.max(...list.map((c) => c.sortOrder)) + 1;

  function finish(message: string) {
    setNotice(message);
    setEditing(null);
  }

  function confirmRemove() {
    if (!removing) return;
    const done = (message: string) => {
      setNotice(message);
      setRemoving(null);
    };
    if (removing.kind === "class") {
      deleteClass.mutate(removing.cls.id, { onSuccess: () => done(`Deleted ${removing.cls.name}.`) });
    } else {
      deleteSection.mutate(removing.section.id, {
        onSuccess: () => done(`Deleted section ${removing.section.name} of ${removing.cls.name}.`),
      });
    }
  }

  const removeMutation = removing?.kind === "section" ? deleteSection : deleteClass;

  const dialogTitle =
    editing?.kind === "class"
      ? editing.cls
        ? `Edit ${editing.cls.name}`
        : "Add a class"
      : editing?.kind === "section"
        ? editing.section
          ? `Edit section ${editing.section.name}`
          : `Add a section to ${editing.cls.name}`
        : "";

  return (
    <>
      <PageHeader
        title="Classes"
        description="Each class has sections. Students are placed in a section, and each section has its own seat limit."
        actions={
          <Button
            onClick={() => {
              setNotice(null);
              setEditing({ kind: "class" });
            }}
          >
            Add class
          </Button>
        }
      />

      <Notice message={notice} onDismiss={() => setNotice(null)} />

      {classes.error && !classes.data ? (
        <ErrorNotice what="classes" error={classes.error} onRetry={() => void classes.refetch()} />
      ) : classes.isPending ? (
        <RowsSkeleton />
      ) : list.length === 0 ? (
        <EmptyNotice>No classes yet. Add your first class, then add its sections.</EmptyNotice>
      ) : (
        <div className="max-w-4xl">
          {list.map((cls) => (
            <section key={cls.id} aria-labelledby={`class-${cls.id}`} className="mb-10">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink/70 pb-2">
                <h2 id={`class-${cls.id}`} className="font-display text-xl font-semibold">
                  {cls.name}
                </h2>
                <div className="flex flex-wrap gap-1">
                  <Button
                    variant="quiet"
                    onClick={() => {
                      setNotice(null);
                      setEditing({ kind: "class", cls });
                    }}
                    aria-label={`Rename ${cls.name}`}
                  >
                    Rename
                  </Button>
                  <Button
                    variant="quiet"
                    onClick={() => {
                      deleteClass.reset();
                      setRemoving({ kind: "class", cls });
                    }}
                    aria-label={`Delete ${cls.name}`}
                  >
                    Delete
                  </Button>
                </div>
              </div>
              <SectionRows
                cls={cls}
                onEdit={(section) => {
                  setNotice(null);
                  setEditing({ kind: "section", cls, section });
                }}
                onRemove={(section) => {
                  deleteSection.reset();
                  setRemoving({ kind: "section", cls, section });
                }}
              />
              <Button
                variant="secondary"
                className="mt-3"
                onClick={() => {
                  setNotice(null);
                  setEditing({ kind: "section", cls });
                }}
              >
                Add section
              </Button>
            </section>
          ))}
        </div>
      )}

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={dialogTitle}>
        {editing?.kind === "class" ? (
          <ClassForm cls={editing.cls} nextOrder={nextOrder} onDone={finish} onCancel={() => setEditing(null)} />
        ) : editing?.kind === "section" ? (
          <SectionForm classId={editing.cls.id} section={editing.section} onDone={finish} onCancel={() => setEditing(null)} />
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={removing !== null}
        title={removing?.kind === "section" ? `Delete section ${removing.section.name}?` : `Delete ${removing?.cls.name ?? "class"}?`}
        confirmLabel="Delete"
        danger
        busy={removeMutation.isPending}
        error={removeMutation.error}
        onCancel={() => setRemoving(null)}
        onConfirm={confirmRemove}
      >
        {removing?.kind === "section" ? (
          <p>
            Section {removing.section.name} of {removing.cls.name} will be deleted. A section that still has students can’t be
            deleted. Move them to another section first.
          </p>
        ) : (
          <p>
            {removing?.cls.name} will be deleted. A class that still has sections can’t be deleted. Delete its sections first.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
