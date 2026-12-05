import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { QueryKey } from "@tanstack/react-query";
import { api, changePassword } from "./api";
import type {
  AttendanceSheet,
  AttendanceStatus,
  ClassRow,
  Gender,
  ParentRelation,
  PrincipalRow,
  Role,
  SchoolDetail,
  SchoolStatus,
  StudentDetail,
  StudentStatus,
  UserRow,
} from "./types";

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

// Principal accounts Super Admin ke raste se chalte hain: /schools/:id/principals/:userId.
// Teacher / Parent principal ke raste se: /users/:id. Dono ek hi screens use karte hain.
function accountPath(id: string, schoolId?: string): string {
  return schoolId ? `/schools/${schoolId}/principals/${id}` : `/users/${id}`;
}

const accountKeys = (schoolId?: string): QueryKey[] => (schoolId ? [["schools"]] : USER_KEYS);

export const useUpdateAccount = (schoolId?: string) =>
  useWrite(
    (v: { id: string; body: { fullName: string; email: string } }) =>
      api<{ id: string; fullName: string; email: string }>(accountPath(v.id, schoolId), { method: "PATCH", body: v.body }),
    schoolId ? accountKeys(schoolId) : [...USER_KEYS, ["classes"], ["students"]],
  );

export const useSetAccountActive = (schoolId?: string) =>
  useWrite(
    (v: { id: string; isActive: boolean }) =>
      api<{ id: string; isActive: boolean }>(`${accountPath(v.id, schoolId)}/status`, {
        method: "PATCH",
        body: { isActive: v.isActive },
      }),
    accountKeys(schoolId),
  );

export const useResetPassword = (schoolId?: string) =>
  useWrite(
    (v: { id: string; newPassword: string }) =>
      api(`${accountPath(v.id, schoolId)}/reset-password`, { method: "POST", body: { newPassword: v.newPassword } }),
    [],
  );

// ---------- schools (Super Admin) ----------

export interface NewSchool {
  name: string;
  slug?: string;
  studentLimit: number;
  monthlyRent: number;
  yearlyRent: number;
  principal: { fullName: string; email: string; password: string };
}

export interface SchoolChanges {
  name?: string;
  slug?: string;
  studentLimit?: number;
  monthlyRent?: number;
  yearlyRent?: number;
}

const SCHOOL_KEYS: QueryKey[] = [["schools"]];

export const useCreateSchool = () =>
  useWrite((body: NewSchool) => api<{ school: SchoolDetail; principal: PrincipalRow | null }>("/schools", { method: "POST", body }), SCHOOL_KEYS);

export const useUpdateSchool = (id: string) =>
  useWrite((body: SchoolChanges) => api<SchoolDetail>(`/schools/${id}`, { method: "PATCH", body }), SCHOOL_KEYS);

export const useSetSchoolStatus = (id: string) =>
  useWrite((status: SchoolStatus) => api<SchoolDetail>(`/schools/${id}/status`, { method: "PATCH", body: { status } }), SCHOOL_KEYS);

export const useAddPrincipal = (schoolId: string) =>
  useWrite(
    (body: { fullName: string; email: string; password: string }) =>
      api<PrincipalRow>(`/schools/${schoolId}/principals`, { method: "POST", body }),
    SCHOOL_KEYS,
  );

// ---------- my own password ----------

export const useChangePassword = () =>
  useMutation({ mutationFn: (v: { currentPassword: string; newPassword: string }) => changePassword(v) });

// ---------- attendance ----------

export interface AttendanceEntry {
  studentId: string;
  status: AttendanceStatus;
  note: string | null;
}

// Backend naye sheet ke saath jawab deta hai, wohi seedha cache me rakh dete hain (dobara fetch ki zaroorat nahi).
export function useSaveAttendance() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { sectionId: string; date: string; entries: AttendanceEntry[] }) =>
      api<AttendanceSheet>("/attendance/sheet", { method: "PUT", body: v }),
    onSuccess: (sheet, v) => {
      client.setQueryData(["attendance", "sheet", v.sectionId, v.date], sheet);
      return Promise.all(
        ["overview", "summary", "student"].map((kind) =>
          client.invalidateQueries({ queryKey: ["attendance", kind] }),
        ),
      );
    },
  });
}
