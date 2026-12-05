// Backend ke response shapes (NestJS, /api/v1).

export type Role = "SUPER_ADMIN" | "PRINCIPAL" | "TEACHER" | "PARENT";

export interface SessionSchool {
  id: string;
  code: string;
  name: string;
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  schoolId: string | null;
  school: SessionSchool | null;
}

export interface SessionResponse {
  accessToken: string;
  user: SessionUser;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export type SchoolStatus = "active" | "inactive" | "suspended";

export interface SchoolRow {
  id: string;
  code: string;
  name: string;
  slug: string | null;
  status: SchoolStatus;
  studentLimit: number;
  activeStudents: number;
  monthlyRent: string;
  yearlyRent: string;
  createdAt: string;
}

export type StudentStatus = "ACTIVE" | "LEFT" | "GRADUATED";

export interface StudentRow {
  id: string;
  admissionNo: string;
  fullName: string;
  fatherName: string | null;
  gender: "MALE" | "FEMALE" | "OTHER";
  dateOfBirth: string | null;
  admissionDate: string;
  phone: string | null;
  address: string | null;
  status: StudentStatus;
  sectionId: string | null;
  sectionName: string | null;
  classId: string | null;
  className: string | null;
}

export interface Capacity {
  limit: number;
  used: number;
  remaining: number;
}

export interface ClassRow {
  id: string;
  name: string;
  sortOrder: number;
}

export type Gender = StudentRow["gender"];

export type ParentRelation = "FATHER" | "MOTHER" | "GUARDIAN" | "OTHER";

export interface ParentLink {
  userId: string;
  fullName: string;
  email: string;
  isActive: boolean;
  relation: ParentRelation;
}

// Principal ko student ke saath parents ki list bhi milti hai.
export interface StudentDetail extends StudentRow {
  parents: ParentLink[];
}

export interface SectionRow {
  id: string;
  classId: string;
  name: string;
  capacity: number;
  classTeacherId: string | null;
  classTeacherName: string | null;
  studentCount: number;
}

export interface UserRow {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

// GET /schools/:id (list row se activeStudents ke baghair)
export type SchoolDetail = Omit<SchoolRow, "activeStudents">;

export interface SchoolUsage {
  studentLimit: number;
  activeStudents: number;
  remaining: number;
}

export interface PrincipalRow {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
}

// ---------- attendance ----------

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "LEAVE";

export interface AttendanceCounts {
  present: number;
  absent: number;
  late: number;
  leave: number;
}

export interface SheetStudent {
  studentId: string;
  admissionNo: string;
  fullName: string;
  gender: Gender;
  // null = abhi mark nahi hua
  status: AttendanceStatus | null;
  note: string | null;
}

export interface SectionRef {
  id: string;
  name: string;
  classId: string;
  className: string;
}

export interface AttendanceSheet {
  date: string;
  section: SectionRef;
  students: SheetStudent[];
  summary: AttendanceCounts & { total: number; marked: number; unmarked: number };
  markedBy: { fullName: string; at: string } | null;
}

export type SectionDayState = "NO_STUDENTS" | "NOT_MARKED" | "PARTIAL" | "COMPLETE";

export interface OverviewSection extends AttendanceCounts {
  sectionId: string;
  sectionName: string;
  classId: string;
  className: string;
  classTeacher: string | null;
  students: number;
  marked: number;
  state: SectionDayState;
}

export interface AttendanceOverview {
  date: string;
  totals: AttendanceCounts & { sections: number; sectionsMarked: number; students: number; marked: number };
  sections: OverviewSection[];
}

export interface AttendanceRecordRow {
  date: string;
  status: AttendanceStatus;
  note: string | null;
  sectionId: string;
}

export interface AttendanceSummaryCounts extends AttendanceCounts {
  total: number;
  // (present + late) / total. Koi din mark na hua ho to null.
  percentage: number | null;
}

export interface StudentAttendance {
  student: {
    id: string;
    admissionNo: string;
    fullName: string;
    status: StudentStatus;
    sectionId: string | null;
    sectionName: string | null;
    className: string | null;
  };
  from: string;
  to: string;
  summary: AttendanceSummaryCounts;
  records: AttendanceRecordRow[];
}

export interface SectionAttendanceStudent extends AttendanceSummaryCounts {
  studentId: string;
  admissionNo: string;
  fullName: string;
}

export interface SectionAttendanceSummary {
  section: SectionRef;
  from: string;
  to: string;
  daysMarked: number;
  students: SectionAttendanceStudent[];
}
