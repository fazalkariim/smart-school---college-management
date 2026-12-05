import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type {
  AttendanceOverview,
  AttendanceSheet,
  Capacity,
  ClassRow,
  Page,
  PrincipalRow,
  Role,
  SchoolDetail,
  SchoolRow,
  SchoolUsage,
  SectionAttendanceSummary,
  SectionRow,
  StudentAttendance,
  StudentDetail,
  StudentRow,
  StudentStatus,
  UserRow,
} from "./types";

export function useSchools(params: { page: number; search: string }) {
  return useQuery({
    queryKey: ["schools", params],
    queryFn: () =>
      api<Page<SchoolRow>>("/schools", { query: { page: params.page, limit: 15, search: params.search } }),
    placeholderData: keepPreviousData,
  });
}

export function useSchoolDetail(id: string | null) {
  return useQuery({
    queryKey: ["schools", "detail", id],
    queryFn: () => api<SchoolDetail>(`/schools/${id}`),
    enabled: id !== null,
  });
}

export function useSchoolUsage(id: string | null) {
  return useQuery({
    queryKey: ["schools", "usage", id],
    queryFn: () => api<SchoolUsage>(`/schools/${id}/usage`),
    enabled: id !== null,
  });
}

export function usePrincipals(schoolId: string | null) {
  return useQuery({
    queryKey: ["schools", "principals", schoolId],
    queryFn: () => api<PrincipalRow[]>(`/schools/${schoolId}/principals`),
    enabled: schoolId !== null,
  });
}

export function useStudents(params: { page: number; search: string; status?: StudentStatus }) {
  return useQuery({
    queryKey: ["students", params],
    queryFn: () =>
      api<Page<StudentRow>>("/students", {
        query: { page: params.page, limit: 20, search: params.search, status: params.status },
      }),
    placeholderData: keepPreviousData,
  });
}

export function useCapacity() {
  return useQuery({ queryKey: ["students", "capacity"], queryFn: () => api<Capacity>("/students/capacity") });
}

export function useClasses() {
  return useQuery({ queryKey: ["classes"], queryFn: () => api<ClassRow[]>("/classes") });
}

// Sirf total chahiye, is liye limit=1
export function useUserCount(role: Role) {
  return useQuery({
    queryKey: ["users", "count", role],
    queryFn: async () => (await api<Page<unknown>>("/users", { query: { role, limit: 1 } })).total,
  });
}

export function useStudent(id: string | null) {
  return useQuery({
    queryKey: ["students", "detail", id],
    queryFn: () => api<StudentDetail>(`/students/${id}`),
    enabled: id !== null,
  });
}

export function useClassSections(classId: string) {
  return useQuery({
    queryKey: ["classes", classId, "sections"],
    queryFn: () => api<SectionRow[]>(`/classes/${classId}/sections`),
  });
}

export interface ClassWithSections {
  id: string;
  name: string;
  sections: SectionRow[];
}

// Student ko section dene ke liye sab classes ke sections ek saath chahiye hote hain.
export function useSectionOptions() {
  const classes = useClasses();
  const list = classes.data ?? [];
  const results = useQueries({
    queries: list.map((c) => ({
      queryKey: ["classes", c.id, "sections"],
      queryFn: () => api<SectionRow[]>(`/classes/${c.id}/sections`),
    })),
  });
  const groups: ClassWithSections[] = list.map((c, i) => ({ id: c.id, name: c.name, sections: results[i]?.data ?? [] }));
  const pending = classes.isPending || results.some((r) => r.isPending);
  const error = classes.error ?? results.find((r) => r.error)?.error ?? null;
  return { groups, pending, error, hasClasses: list.length > 0 };
}

export function useAccounts(params: { role: "TEACHER" | "PARENT"; page: number; search: string }) {
  return useQuery({
    queryKey: ["users", "list", params],
    queryFn: () =>
      api<Page<UserRow>>("/users", {
        query: { role: params.role, page: params.page, limit: 20, search: params.search },
      }),
    placeholderData: keepPreviousData,
  });
}

// Select me dikhane ke liye active accounts (backend ka max limit 100 hai).
export function useAccountOptions(role: "TEACHER" | "PARENT") {
  return useQuery({
    queryKey: ["users", "options", role],
    queryFn: () => api<Page<UserRow>>("/users", { query: { role, isActive: true, limit: 100 } }),
  });
}

// ---------- attendance ----------

export function useAttendanceOverview(date: string) {
  return useQuery({
    queryKey: ["attendance", "overview", date],
    queryFn: () => api<AttendanceOverview>("/attendance/overview", { query: { date } }),
    placeholderData: keepPreviousData,
  });
}

export function useAttendanceSheet(sectionId: string, date: string) {
  return useQuery({
    queryKey: ["attendance", "sheet", sectionId, date],
    queryFn: () => api<AttendanceSheet>("/attendance/sheet", { query: { sectionId, date } }),
  });
}

export function useSectionAttendanceSummary(sectionId: string, range: { from: string; to: string }) {
  return useQuery({
    queryKey: ["attendance", "summary", sectionId, range.from, range.to],
    queryFn: () => api<SectionAttendanceSummary>(`/attendance/sections/${sectionId}/summary`, { query: range }),
    placeholderData: keepPreviousData,
  });
}

export function useStudentAttendance(studentId: string | null, range: { from: string; to: string }) {
  return useQuery({
    queryKey: ["attendance", "student", studentId, range.from, range.to],
    queryFn: () => api<StudentAttendance>(`/attendance/students/${studentId}`, { query: range }),
    enabled: studentId !== null,
    placeholderData: keepPreviousData,
  });
}
