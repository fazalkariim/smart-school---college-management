import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { QueryKey } from "@tanstack/react-query";
import { api } from "./api";
import type { ClassRow, Gender, ParentRelation, Role, StudentDetail, StudentStatus, UserRow } from "./types";

// Har write ke baad wo lists dobara load hoti hain jo us se badal sakti hain.
function useWrite<V, R = unknown>(run: (vars: V) => Promise<R>, keys: QueryKey[]) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey }))),
  });
}

const STUDENT_KEYS: QueryKey[] = [["students"], ["classes"]];
const CLASS_KEYS: QueryKey[] = [["classes"], ["students"]];
const USER_KEYS: QueryKey[] = [["users"]];

// ---------- students ----------

export interface NewStudent {
  fullName: string;
  gender: Gender;
  fatherName?: string;
  dateOfBirth?: string;
  admissionNo?: string;
  admissionDate?: string;
  phone?: string;
  address?: string;
  sectionId?: string;
  parents?: { userId: string; relation: ParentRelation }[];
}

export interface StudentChanges {
  fullName?: string;
  gender?: Gender;
  fatherName?: string | null;
  dateOfBirth?: string | null;
  admissionNo?: string;
  admissionDate?: string;
  phone?: string | null;
  address?: string | null;
}

export const useCreateStudent = () =>
  useWrite((body: NewStudent) => api<StudentDetail>("/students", { method: "POST", body }), STUDENT_KEYS);

export const useUpdateStudent = () =>
  useWrite(
    (v: { id: string; body: StudentChanges }) =>
      api<StudentDetail>(`/students/${v.id}`, { method: "PATCH", body: v.body }),
    STUDENT_KEYS,
  );

export const useAssignSection = () =>
  useWrite(
    (v: { id: string; sectionId: string | null }) =>
      api<StudentDetail>(`/students/${v.id}/section`, { method: "PATCH", body: { sectionId: v.sectionId } }),
    STUDENT_KEYS,
  );

export const useSetStudentStatus = () =>
  useWrite(
    (v: { id: string; status: StudentStatus }) =>
      api<StudentDetail>(`/students/${v.id}/status`, { method: "PATCH", body: { status: v.status } }),
    STUDENT_KEYS,
  );

// The open record sheet still watches this student while the delete finishes, so its own
// detail query is left alone. Refreshing it would ask the server for a student that is gone.
export function useDeleteStudent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<{ deleted: boolean }>(`/students/${id}`, { method: "DELETE" }),
    onSuccess: (_result, id) =>
      Promise.all([
        client.invalidateQueries({
          queryKey: ["students"],
          predicate: (q) => !(q.queryKey[1] === "detail" && q.queryKey[2] === id),
        }),
        client.invalidateQueries({ queryKey: ["classes"] }),
      ]),
  });
}

export const useLinkParent = () =>
  useWrite(
    (v: { id: string; userId: string; relation: ParentRelation }) =>
      api<StudentDetail>(`/students/${v.id}/parents`, {
        method: "POST",
        body: { userId: v.userId, relation: v.relation },
      }),
    STUDENT_KEYS,
  );

export const useUnlinkParent = () =>
  useWrite(
    (v: { id: string; userId: string }) =>
      api<StudentDetail>(`/students/${v.id}/parents/${v.userId}`, { method: "DELETE" }),
    STUDENT_KEYS,
  );

// ---------- classes and sections ----------

export interface ClassInput {
  name: string;
  sortOrder?: number;
}

export interface SectionInput {
  name: string;
  capacity?: number;
  classTeacherId?: string | null;
}

export const useCreateClass = () =>
  useWrite((body: ClassInput) => api("/classes", { method: "POST", body }), CLASS_KEYS);

export const useUpdateClass = () =>
  useWrite((v: { id: string; body: ClassInput }) => api(`/classes/${v.id}`, { method: "PATCH", body: v.body }), CLASS_KEYS);

// A deleted class must leave the list first. Refreshing everything under ["classes"] would ask
// the server for the sections of a class that no longer exists, and that request answers 404.
export function useDeleteClass() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`/classes/${id}`, { method: "DELETE" }),
    onSuccess: async (_result, id) => {
      client.setQueryData<ClassRow[]>(["classes"], (old) => old?.filter((c) => c.id !== id));
      await Promise.all([
        client.invalidateQueries({ queryKey: ["classes"], exact: true }),
        client.invalidateQueries({ queryKey: ["students"] }),
      ]);
    },
  });
}

export const useCreateSection = () =>
  useWrite(
    (v: { classId: string; body: SectionInput }) =>
      api(`/classes/${v.classId}/sections`, { method: "POST", body: v.body }),
    CLASS_KEYS,
  );

export const useUpdateSection = () =>
  useWrite((v: { id: string; body: SectionInput }) => api(`/sections/${v.id}`, { method: "PATCH", body: v.body }), CLASS_KEYS);

export const useDeleteSection = () =>
  useWrite((id: string) => api(`/sections/${id}`, { method: "DELETE" }), CLASS_KEYS);

// ---------- teacher and parent accounts ----------

export interface NewAccount {
  fullName: string;
  email: string;
  password: string;
  role: Extract<Role, "TEACHER" | "PARENT">;
}

export const useCreateAccount = () =>
  useWrite((body: NewAccount) => api<UserRow>("/users", { method: "POST", body }), USER_KEYS);

export const useUpdateAccount = () =>
  useWrite(
    (v: { id: string; body: { fullName: string; email: string } }) =>
      api<UserRow>(`/users/${v.id}`, { method: "PATCH", body: v.body }),
    [...USER_KEYS, ["classes"], ["students"]],
  );

export const useSetAccountActive = () =>
  useWrite(
    (v: { id: string; isActive: boolean }) =>
      api<UserRow>(`/users/${v.id}/status`, { method: "PATCH", body: { isActive: v.isActive } }),
    USER_KEYS,
  );

export const useResetPassword = () =>
  useWrite((v: { id: string; newPassword: string }) =>
    api(`/users/${v.id}/reset-password`, { method: "POST", body: { newPassword: v.newPassword } }),
    [],
  );
