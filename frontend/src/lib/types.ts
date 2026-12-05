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
