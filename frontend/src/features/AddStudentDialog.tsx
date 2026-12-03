"use client";

import { Dialog } from "@/components/ui/Dialog";
import { useCreateStudent } from "@/lib/mutations";
import { useCapacity } from "@/lib/queries";
import { StudentForm, toNewStudent } from "./StudentForm";

export function AddStudentDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (message: string) => void;
}) {
  const create = useCreateStudent();
  const capacity = useCapacity();
  const full = capacity.data?.remaining === 0;

  function close() {
    create.reset();
    onClose();
  }

  return (
    <Dialog open={open} onClose={close} title="Add a student" description="Admission number and date are filled in for you if you leave them empty.">
      <StudentForm
        mode="create"
        submitLabel="Add student"
        busy={create.isPending}
        error={create.error}
        blockedReason={
          full
            ? `All ${capacity.data?.limit} seats are in use. Contact AB AYBIL EDU to raise your student limit.`
            : undefined
        }
        onCancel={close}
        onSubmit={(r) =>
          create.mutate(toNewStudent(r), {
            onSuccess: (s) => {
              create.reset();
              onAdded(`Added ${s.fullName} with admission no. ${s.admissionNo}.`);
              onClose();
            },
          })
        }
      />
    </Dialog>
  );
}
