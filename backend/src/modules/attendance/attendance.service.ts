import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { TenantDbService } from '../../tenancy/tenant-db.service';
import { loadTeacherScope } from '../academic/teacher-scope';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { AttendanceStatus } from './attendance-record.entity';
import { addDays, daysBetween, todayInSchool } from './attendance.dates';
import { AttendanceEntryDto, RangeQueryDto, SaveSheetDto, SheetQueryDto } from './dto/attendance.dto';

const MAX_RANGE_DAYS = 366;
const DEFAULT_RANGE_DAYS = 30;

export interface SectionInfo {
  id: string;
  name: string;
  classId: string;
  className: string;
}

export interface Counts {
  present: number;
  absent: number;
  late: number;
  leave: number;
  total: number;
  // (present + late) / total, 1 decimal. Koi din mark na hua ho to null.
  percentage: number | null;
}

export type SectionDayState = 'NO_STUDENTS' | 'NOT_MARKED' | 'PARTIAL' | 'COMPLETE';

const percentage = (c: Pick<Counts, 'present' | 'late' | 'total'>): number | null =>
  c.total ? Math.round(((c.present + c.late) / c.total) * 1000) / 10 : null;

function withPercentage(c: Omit<Counts, 'percentage'>): Counts {
  return { ...c, percentage: percentage(c) };
}

@Injectable()
export class AttendanceService {
  constructor(private readonly tenantDb: TenantDbService) {}

  // ---------- Sheet (Principal / Teacher) ----------

  // Ek section ki ek din ki hazri: active students aur unka status (null = abhi mark nahi hua)
  sheet(user: JwtPayload, q: SheetQueryDto) {
    const date = q.date ?? todayInSchool();
    this.assertNotFuture(date);
    return this.tenantDb.run(async (em) => {
      const section = await this.loadSection(em, user, q.sectionId);
      return this.buildSheet(em, section, date);
    });
  }

  // Bulk mark/update. Jin students ka entry nahi diya wo waise hi rehte hain.
  saveSheet(user: JwtPayload, dto: SaveSheetDto) {
    this.assertNotFuture(dto.date);
    this.assertNoDuplicates(dto.entries);
    return this.tenantDb.run(async (em) => {
      const section = await this.loadSection(em, user, dto.sectionId);
      const schoolId = this.tenantDb.requireSchoolId();

      const ids = dto.entries.map((e) => e.studentId);
      const valid = (await em.query(
        `SELECT id FROM students
          WHERE id = ANY($1::uuid[]) AND section_id = $2 AND status = 'ACTIVE'
            AND deleted_at IS NULL`,
        [ids, section.id],
      )) as { id: string }[];
      const validIds = new Set(valid.map((r) => r.id));
      const invalid = ids.filter((id) => !validIds.has(id));
      if (invalid.length) {
        throw new BadRequestException(
          `${invalid.length} student(s) are not active students of ${section.className} - ${section.name}`,
        );
      }

      // Jo badla nahi uski row (aur "kis ne mark kiya") waisi hi rehti hai
      await em.query(
        `INSERT INTO attendance_records (school_id, student_id, section_id, attendance_date, status, note, marked_by_id)
         SELECT $1, e.student_id, $2, $3::date, e.status::attendance_records_status_enum, e.note, $4
           FROM unnest($5::uuid[], $6::text[], $7::text[]) AS e(student_id, status, note)
         ON CONFLICT (student_id, attendance_date) DO UPDATE
            SET status = EXCLUDED.status, note = EXCLUDED.note, section_id = EXCLUDED.section_id,
                marked_by_id = EXCLUDED.marked_by_id, updated_at = now()
          WHERE attendance_records.status IS DISTINCT FROM EXCLUDED.status
             OR attendance_records.note IS DISTINCT FROM EXCLUDED.note
             OR attendance_records.section_id IS DISTINCT FROM EXCLUDED.section_id`,
        [
          schoolId,
          section.id,
          dto.date,
          user.sub,
          ids,
          dto.entries.map((e) => e.status),
          dto.entries.map((e) => e.note?.trim() || null),
        ],
      );

      return this.buildSheet(em, section, dto.date);
    });
  }

  // ---------- History & summaries ----------

  // Ek bachay ki history. Principal: sab, Teacher: apne sections ke, Parent: apne bachay
  studentHistory(user: JwtPayload, studentId: string, q: RangeQueryDto) {
    const { from, to } = this.resolveRange(q);
    return this.tenantDb.run(async (em) => {
      const student = await this.loadStudentForRead(em, user, studentId);
      const records = (await em.query(
        `SELECT to_char(attendance_date, 'YYYY-MM-DD') AS date, status, note, section_id AS "sectionId"
           FROM attendance_records
          WHERE student_id = $1 AND attendance_date BETWEEN $2::date AND $3::date
          ORDER BY attendance_date DESC`,
        [studentId, from, to],
      )) as { date: string; status: AttendanceStatus; note: string | null; sectionId: string }[];

      const count = (s: AttendanceStatus) => records.filter((r) => r.status === s).length;
      const summary = withPercentage({
        present: count(AttendanceStatus.PRESENT),
        absent: count(AttendanceStatus.ABSENT),
        late: count(AttendanceStatus.LATE),
        leave: count(AttendanceStatus.LEAVE),
        total: records.length,
      });
      return { student, from, to, summary, records };
    });
  }

  // Section ke har active student ke present/absent/late/leave ginti (register ka mahina-wari hisaab)
  sectionSummary(user: JwtPayload, sectionId: string, q: RangeQueryDto) {
    const { from, to } = this.resolveRange(q);
    return this.tenantDb.run(async (em) => {
      const section = await this.loadSection(em, user, sectionId);
      const rows = (await em.query(
        `SELECT s.id AS "studentId", s.admission_no AS "admissionNo", s.full_name AS "fullName",
                count(ar.id) FILTER (WHERE ar.status = 'PRESENT')::int AS present,
                count(ar.id) FILTER (WHERE ar.status = 'ABSENT')::int AS absent,
                count(ar.id) FILTER (WHERE ar.status = 'LATE')::int AS late,
                count(ar.id) FILTER (WHERE ar.status = 'LEAVE')::int AS leave,
                count(ar.id)::int AS total
           FROM students s
           LEFT JOIN attendance_records ar
                  ON ar.student_id = s.id AND ar.attendance_date BETWEEN $2::date AND $3::date
          WHERE s.section_id = $1 AND s.status = 'ACTIVE' AND s.deleted_at IS NULL
          GROUP BY s.id
          ORDER BY s.full_name, s.admission_no`,
        [section.id, from, to],
      )) as (Omit<Counts, 'percentage'> & { studentId: string; admissionNo: string; fullName: string })[];

      const days = (await em.query(
        `SELECT count(DISTINCT attendance_date)::int AS n FROM attendance_records
          WHERE section_id = $1 AND attendance_date BETWEEN $2::date AND $3::date`,
        [section.id, from, to],
      )) as { n: number }[];

      return {
        section,
        from,
        to,
        daysMarked: days[0].n,
        students: rows.map((r) => ({ ...r, percentage: percentage(r) })),
      };
    });
  }

  // Ek din me har section ka haal: kis ne attendance lagayi, kis ne nahi. Teacher ko sirf apne sections.
  overview(user: JwtPayload, dateParam?: string) {
    const date = dateParam ?? todayInSchool();
    this.assertNotFuture(date);
    return this.tenantDb.run(async (em) => {
      const params: unknown[] = [date];
      let scopeSql = '';
      if (user.role === Role.TEACHER) {
        const scope = await loadTeacherScope(em, user.sub);
        params.push(scope.sectionIds);
        scopeSql = ' AND sec.id = ANY($2::uuid[])';
      }

      const rows = (await em.query(
        `SELECT sec.id AS "sectionId", sec.name AS "sectionName", c.id AS "classId", c.name AS "className",
                ct.full_name AS "classTeacher",
                count(s.id)::int AS students,
                count(ar.id)::int AS marked,
                count(ar.id) FILTER (WHERE ar.status = 'PRESENT')::int AS present,
                count(ar.id) FILTER (WHERE ar.status = 'ABSENT')::int AS absent,
                count(ar.id) FILTER (WHERE ar.status = 'LATE')::int AS late,
                count(ar.id) FILTER (WHERE ar.status = 'LEAVE')::int AS leave
           FROM sections sec
           JOIN classes c ON c.id = sec.class_id AND c.deleted_at IS NULL
           LEFT JOIN users ct ON ct.id = sec.class_teacher_id
           LEFT JOIN students s
                  ON s.section_id = sec.id AND s.status = 'ACTIVE' AND s.deleted_at IS NULL
           LEFT JOIN attendance_records ar ON ar.student_id = s.id AND ar.attendance_date = $1::date
          WHERE sec.deleted_at IS NULL${scopeSql}
          GROUP BY sec.id, c.id, ct.full_name
          ORDER BY c.sort_order, c.name, sec.name`,
        params,
      )) as {
        sectionId: string;
        sectionName: string;
        classId: string;
        className: string;
        classTeacher: string | null;
        students: number;
        marked: number;
        present: number;
        absent: number;
        late: number;
        leave: number;
      }[];

      const sections = rows.map((r) => ({ ...r, state: this.dayState(r.students, r.marked) }));
      const sum = (pick: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + pick(r), 0);
      return {
        date,
        totals: {
          sections: rows.length,
          sectionsMarked: sections.filter((s) => s.state === 'COMPLETE').length,
          students: sum((r) => r.students),
          marked: sum((r) => r.marked),
          present: sum((r) => r.present),
          absent: sum((r) => r.absent),
          late: sum((r) => r.late),
          leave: sum((r) => r.leave),
        },
        sections,
      };
    });
  }

  // ---------- helpers ----------

  private dayState(students: number, marked: number): SectionDayState {
    if (students === 0) return 'NO_STUDENTS';
    if (marked === 0) return 'NOT_MARKED';
    return marked >= students ? 'COMPLETE' : 'PARTIAL';
  }

  private assertNotFuture(date: string): void {
    if (date > todayInSchool()) throw new BadRequestException('Attendance cannot be marked for a future date');
  }

  private assertNoDuplicates(entries: AttendanceEntryDto[]): void {
    if (new Set(entries.map((e) => e.studentId)).size !== entries.length) {
      throw new BadRequestException('The same student is listed twice');
    }
  }

  // from/to khali ho to aakhri 30 din (aaj tak)
  private resolveRange(q: RangeQueryDto): { from: string; to: string } {
    const to = q.to ?? todayInSchool();
    const from = q.from ?? addDays(to, -(DEFAULT_RANGE_DAYS - 1));
    if (from > to) throw new BadRequestException('"from" must not be after "to"');
    if (daysBetween(from, to) + 1 > MAX_RANGE_DAYS) {
      throw new BadRequestException('The date range cannot be longer than one year');
    }
    return { from, to };
  }

  // Section maujood ho aur teacher ho to uska apna ho. Warna 404 (baqi modules ki tarah)
  private async loadSection(em: EntityManager, user: JwtPayload, sectionId: string): Promise<SectionInfo> {
    const rows = (await em.query(
      `SELECT sec.id, sec.name, sec.class_id AS "classId", c.name AS "className"
         FROM sections sec JOIN classes c ON c.id = sec.class_id
        WHERE sec.id = $1 AND sec.deleted_at IS NULL AND c.deleted_at IS NULL`,
      [sectionId],
    )) as SectionInfo[];
    if (!rows.length) throw new NotFoundException('Section not found');
    if (user.role === Role.TEACHER) {
      const scope = await loadTeacherScope(em, user.sub);
      if (!scope.sectionIds.includes(sectionId)) throw new NotFoundException('Section not found');
    }
    return rows[0];
  }

  // Student ki history dekhne ka haq: Principal sab, Teacher apne sections, Parent apne bachay
  private async loadStudentForRead(em: EntityManager, user: JwtPayload, studentId: string) {
    const where = ['s.id = $1', 's.deleted_at IS NULL'];
    const params: unknown[] = [studentId];
    if (user.role === Role.TEACHER) {
      const scope = await loadTeacherScope(em, user.sub);
      params.push(scope.sectionIds);
      where.push(`s.section_id = ANY($${params.length}::uuid[])`);
    } else if (user.role === Role.PARENT) {
      params.push(user.sub);
      where.push(
        `EXISTS (SELECT 1 FROM student_parents sp WHERE sp.student_id = s.id AND sp.parent_user_id = $${params.length})`,
      );
    }
    const rows = (await em.query(
      `SELECT s.id, s.admission_no AS "admissionNo", s.full_name AS "fullName", s.status,
              s.section_id AS "sectionId", sec.name AS "sectionName", c.name AS "className"
         FROM students s
         LEFT JOIN sections sec ON sec.id = s.section_id
         LEFT JOIN classes c ON c.id = sec.class_id
        WHERE ${where.join(' AND ')}`,
      params,
    )) as {
      id: string;
      admissionNo: string;
      fullName: string;
      status: string;
      sectionId: string | null;
      sectionName: string | null;
      className: string | null;
    }[];
    if (!rows.length) throw new NotFoundException('Student not found');
    return rows[0];
  }

  private async buildSheet(em: EntityManager, section: SectionInfo, date: string) {
    const students = (await em.query(
      `SELECT s.id AS "studentId", s.admission_no AS "admissionNo", s.full_name AS "fullName", s.gender,
              ar.status, ar.note
         FROM students s
         LEFT JOIN attendance_records ar ON ar.student_id = s.id AND ar.attendance_date = $2::date
        WHERE s.section_id = $1 AND s.status = 'ACTIVE' AND s.deleted_at IS NULL
        ORDER BY s.full_name, s.admission_no`,
      [section.id, date],
    )) as {
      studentId: string;
      admissionNo: string;
      fullName: string;
      gender: string;
      status: AttendanceStatus | null;
      note: string | null;
    }[];

    const markedBy = (await em.query(
      `SELECT u.full_name AS "fullName", ar.updated_at AS at
         FROM attendance_records ar JOIN users u ON u.id = ar.marked_by_id
        WHERE ar.section_id = $1 AND ar.attendance_date = $2::date
        ORDER BY ar.updated_at DESC LIMIT 1`,
      [section.id, date],
    )) as { fullName: string; at: Date }[];

    const count = (s: AttendanceStatus) => students.filter((r) => r.status === s).length;
    const marked = students.filter((r) => r.status !== null).length;
    return {
      date,
      section,
      students,
      summary: {
        total: students.length,
        marked,
        unmarked: students.length - marked,
        present: count(AttendanceStatus.PRESENT),
        absent: count(AttendanceStatus.ABSENT),
        late: count(AttendanceStatus.LATE),
        leave: count(AttendanceStatus.LEAVE),
      },
      markedBy: markedBy[0] ?? null,
    };
  }
}
