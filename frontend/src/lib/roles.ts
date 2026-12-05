import type { Role } from "./types";

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Platform admin",
  PRINCIPAL: "Principal",
  TEACHER: "Teacher",
  PARENT: "Parent",
};

export interface NavItem {
  href: string;
  label: string;
}

// Har role ke liye sirf wohi pages jo maujood hain.
export const NAV: Record<Role, NavItem[]> = {
  SUPER_ADMIN: [{ href: "/schools", label: "Schools" }],
  PRINCIPAL: [
    { href: "/dashboard", label: "Overview" },
    { href: "/attendance", label: "Attendance" },
    { href: "/students", label: "Students" },
    { href: "/classes", label: "Classes" },
    { href: "/people", label: "People" },
  ],
  TEACHER: [
    { href: "/attendance", label: "Attendance" },
    { href: "/students", label: "Students" },
  ],
  PARENT: [{ href: "/children", label: "My children" }],
};

export function homeFor(role: Role): string {
  return NAV[role][0].href;
}

export function canOpen(role: Role, pathname: string): boolean {
  return NAV[role].some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
