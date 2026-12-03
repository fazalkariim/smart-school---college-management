import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { PG_UNIQUE_VIOLATION, pgErrorInfo } from '../../common/utils/db-error';
import { rejectNulls } from '../../common/utils/patch';
import { TenantDbService } from '../../tenancy/tenant-db.service';
import { loadTeacherScope } from '../academic/teacher-scope';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { User } from '../users/user.entity';
import {
  AssignSectionDto,
  ChangeStudentStatusDto,
  CreateStudentDto,
  ListStudentsQueryDto,
  ParentLinkDto,
  UpdateStudentDto,
} from './dto/student.dto';
import { StudentParent } from './student-parent.entity';
import { Student, StudentStatus } from './student.entity';

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&');
const today = () => new Date().toISOString().slice(0, 10);

// Student + section + class ke naam. Date ko text me lete hain taake timezone se din na badle.
const STUDENT_SELECT = `
  SELECT s.id, s.admission_no AS "admissionNo", s.full_name AS "fullName", s.father_name AS "fatherName",
         s.gender, to_char(s.date_of_birth, 'YYYY-MM-DD') AS "dateOfBirth",
         to_char(s.admission_date, 'YYYY-MM-DD') AS "admissionDate",
         s.phone, s.address, s.status,
         s.section_id AS "sectionId", sec.name AS "sectionName",
         sec.class_id AS "classId", c.name AS "className",
         s.created_at AS "createdAt"
    FROM students s
    LEFT JOIN sections sec ON sec.id = s.section_id
    LEFT JOIN classes c ON c.id = sec.class_id`;

export interface StudentRow {
  id: string;
  admissionNo: string;
  fullName: string;
  fatherName: string | null;
  gender: string;
  dateOfBirth: string | null;
  admissionDate: string;
  phone: string | null;
  address: string | null;
  status: StudentStatus;
  sectionId: string | null;
  sectionName: string | null;
  classId: string | null;
  className: string | null;
  createdAt: Date;
}

@Injectable()
export class StudentsService {
  constructor(private readonly tenantDb: TenantDbService) {}

  // ---------- reading (Principal / Teacher / Parent) ----------

  list(user: JwtPayload, q: ListStudentsQueryDto) {
    return this.tenantDb.run(async (em) => {
      const where: string[] = ['s.deleted_at IS NULL'];
      const params: unknown[] = [];
      const add = (value: unknown) => {
        params.push(value);
        return `$${params.length}`;
      };

      await this.applyRoleScope(em, user, where, add);

      const term = q.search?.trim();
      if (term) {
        const p = add(`%${escapeLike(term)}%`);
        where.push(`(s.full_name ILIKE ${p} OR s.admission_no ILIKE ${p} OR s.father_name ILIKE ${p})`);
      }
      if (q.status) where.push(`s.status = ${add(q.status)}`);
      if (q.sectionId) where.push(`s.section_id = ${add(q.sectionId)}`);
      if (q.classId) where.push(`sec.class_id = ${add(q.classId)}`);

      const whereSql = ` WHERE ${where.join(' AND ')}`;
      const totalRows = (await em.query(
        `SELECT count(*)::int AS n FROM students s LEFT JOIN sections sec ON sec.id = s.section_id${whereSql}`,
        params,
      )) as { n: number }[];

      const limitP = add(q.limit);
      const offsetP = add((q.page - 1) * q.limit);
      const items = (await em.query(
        `${STUDENT_SELECT}${whereSql} ORDER BY s.full_name, s.admission_no LIMIT ${limitP} OFFSET ${offsetP}`,
        params,
      )) as StudentRow[];

      return { items, total: totalRows[0].n, page: q.page, limit: q.limit };
    });
  }

  // Principal ko parents ki list bhi milti hai
  findOne(user: JwtPayload, id: string) {
    return this.tenantDb.run(async (em) => {
      const where: string[] = ['s.deleted_at IS NULL', 's.id = $1'];
      const params: unknown[] = [id];
      const add = (value: unknown) => {
        params.push(value);
        return `$${params.length}`;
      };
      await this.applyRoleScope(em, user, where, add);

      const rows = (await em.query(`${STUDENT_SELECT} WHERE ${where.join(' AND ')}`, params)) as StudentRow[];
      if (!rows.length) throw new NotFoundException('Student not found');
      if (user.role !== Role.PRINCIPAL) return rows[0];
      return Object.assign({}, rows[0], { parents: await this.parentsOf(em, id) });
    });
  }

  // School ki limit kitni hai, kitni use hui
  capacity() {
    const schoolId = this.tenantDb.requireSchoolId();
    return this.tenantDb.run(async (em) => {
      const limit = await this.schoolLimit(em, schoolId, false);
      const used = await this.activeCount(em, schoolId);
      return { limit, used, remaining: Math.max(limit - used, 0) };
    });
  }

  // ---------- writing (Principal) ----------

  async create(dto: CreateStudentDto) {
    const schoolId = this.tenantDb.requireSchoolId();
    this.assertDates(dto);
    this.assertParentList(dto.parents);

    try {
      return await this.tenantDb.run(async (em) => {
        await this.assertWithinSchoolLimit(em, schoolId);
        if (dto.sectionId) await this.assertSectionHasRoom(em, dto.sectionId);
        if (dto.parents?.length) await this.assertAreParents(em, dto.parents.map((p) => p.userId));

        const admissionNo = dto.admissionNo ?? (await this.nextAdmissionNo(em, schoolId));
        const repo = em.getRepository(Student);
        const student = await repo.save(
          repo.create({
            schoolId,
            admissionNo,
            fullName: dto.fullName,
            fatherName: dto.fatherName ?? null,
            gender: dto.gender,
            dateOfBirth: dto.dateOfBirth ?? null,
            admissionDate: dto.admissionDate ?? today(),
            phone: dto.phone ?? null,
            address: dto.address ?? null,
            status: StudentStatus.ACTIVE,
            sectionId: dto.sectionId ?? null,
          }),
        );
        if (dto.parents?.length) {
          const links = em.getRepository(StudentParent);
          await links.save(
            dto.parents.map((p) =>
              links.create({ schoolId, studentId: student.id, parentUserId: p.userId, relation: p.relation }),
            ),
          );
        }
        return this.detail(em, student.id);
      });
    } catch (e) {
      throw this.mapDbError(e);
    }
  }

  async update(id: string, dto: UpdateStudentDto) {
    rejectNulls(dto, ['fullName', 'gender', 'admissionNo', 'admissionDate']);
    this.assertDates(dto);

    try {
      return await this.tenantDb.run(async (em) => {
        const student = await this.mustFind(em, id);
        if (dto.fullName !== undefined) student.fullName = dto.fullName;
        if (dto.fatherName !== undefined) student.fatherName = dto.fatherName;
        if (dto.gender !== undefined) student.gender = dto.gender;
        if (dto.dateOfBirth !== undefined) student.dateOfBirth = dto.dateOfBirth;
        if (dto.admissionNo !== undefined) student.admissionNo = dto.admissionNo;
        if (dto.admissionDate !== undefined) student.admissionDate = dto.admissionDate;
        if (dto.phone !== undefined) student.phone = dto.phone;
        if (dto.address !== undefined) student.address = dto.address;
        await em.getRepository(Student).save(student);
        return this.detail(em, id);
      });
    } catch (e) {
      throw this.mapDbError(e);
    }
  }

  // Section me daakhla / section badalna / section khali karna
  async assignSection(id: string, dto: AssignSectionDto) {
    if (dto.sectionId === undefined) throw new BadRequestException('sectionId is required (null to clear)');

    return this.tenantDb.run(async (em) => {
      const student = await this.mustFind(em, id);
      if (dto.sectionId !== null) {
        if (student.status !== StudentStatus.ACTIVE) {
          throw new ConflictException('Only active students can be placed in a section');
        }
        if (student.sectionId !== dto.sectionId) await this.assertSectionHasRoom(em, dto.sectionId);
      }
      student.sectionId = dto.sectionId;
      await em.getRepository(Student).save(student);
      return this.detail(em, id);
    });
  }

  async setStatus(id: string, dto: ChangeStudentStatusDto) {
    const schoolId = this.tenantDb.requireSchoolId();
    return this.tenantDb.run(async (em) => {
      const student = await this.mustFind(em, id);
      if (student.status === dto.status) return this.detail(em, id);

      // Dobara ACTIVE karne par bhi school ki limit dekhi jati hai
      if (dto.status === StudentStatus.ACTIVE) await this.assertWithinSchoolLimit(em, schoolId);
      student.status = dto.status;
      // School chorne wale / pass out student ki section ki jagah khali ho jati hai
      if (dto.status !== StudentStatus.ACTIVE) student.sectionId = null;
      await em.getRepository(Student).save(student);
      return this.detail(em, id);
    });
  }

  async remove(id: string) {
    await this.tenantDb.run(async (em) => {
      const student = await this.mustFind(em, id);
      await em.getRepository(Student).softRemove(student);
    });
    return { deleted: true };
  }

  async linkParent(id: string, dto: ParentLinkDto) {
    const schoolId = this.tenantDb.requireSchoolId();
    try {
      return await this.tenantDb.run(async (em) => {
        await this.mustFind(em, id);
        await this.assertAreParents(em, [dto.userId]);
        const repo = em.getRepository(StudentParent);
        await repo.save(repo.create({ schoolId, studentId: id, parentUserId: dto.userId, relation: dto.relation }));
        return this.detail(em, id);
      });
    } catch (e) {
      throw this.mapDbError(e);
    }
  }

  async unlinkParent(id: string, parentUserId: string) {
    return this.tenantDb.run(async (em) => {
      await this.mustFind(em, id);
      const res = await em.getRepository(StudentParent).delete({ studentId: id, parentUserId });
      if (!res.affected) throw new NotFoundException('This parent is not linked to the student');
      return this.detail(em, id);
    });
  }

  // ---------- helpers ----------

  // Teacher: sirf apne sections ke students. Parent: sirf apne bachay.
  private async applyRoleScope(
    em: EntityManager,
    user: JwtPayload,
    where: string[],
    add: (v: unknown) => string,
  ): Promise<void> {
    if (user.role === Role.TEACHER) {
      const scope = await loadTeacherScope(em, user.sub);
      where.push(`s.section_id = ANY(${add(scope.sectionIds)}::uuid[])`);
    } else if (user.role === Role.PARENT) {
      where.push(
        `EXISTS (SELECT 1 FROM student_parents sp WHERE sp.student_id = s.id AND sp.parent_user_id = ${add(user.sub)})`,
      );
    }
  }

  private async detail(em: EntityManager, id: string) {
    const rows = (await em.query(`${STUDENT_SELECT} WHERE s.id = $1 AND s.deleted_at IS NULL`, [id])) as StudentRow[];
    if (!rows.length) throw new NotFoundException('Student not found');
    return Object.assign({}, rows[0], { parents: await this.parentsOf(em, id) });
  }

  private parentsOf(em: EntityManager, studentId: string) {
    return em.query(
      `SELECT sp.parent_user_id AS "userId", u.full_name AS "fullName", u.email, u.is_active AS "isActive", sp.relation
         FROM student_parents sp JOIN users u ON u.id = sp.parent_user_id
        WHERE sp.student_id = $1 ORDER BY u.full_name`,
      [studentId],
    ) as Promise<unknown[]>;
  }

  private async mustFind(em: EntityManager, id: string): Promise<Student> {
    const student = await em.findOne(Student, { where: { id } });
    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  private async schoolLimit(em: EntityManager, schoolId: string, lock: boolean): Promise<number> {
    const rows = (await em.query(`SELECT student_limit FROM schools WHERE id = $1${lock ? ' FOR UPDATE' : ''}`, [
      schoolId,
    ])) as { student_limit: number }[];
    if (!rows.length) throw new NotFoundException('School not found');
    return rows[0].student_limit;
  }

  private async activeCount(em: EntityManager, schoolId: string): Promise<number> {
    const rows = (await em.query(
      `SELECT count(*)::int AS n FROM students WHERE school_id = $1 AND status = 'ACTIVE' AND deleted_at IS NULL`,
      [schoolId],
    )) as { n: number }[];
    return rows[0].n;
  }

  // School row lock hoti hai, taake do principals ek saath akhri jagah na bhar sakein
  private async assertWithinSchoolLimit(em: EntityManager, schoolId: string): Promise<void> {
    const limit = await this.schoolLimit(em, schoolId, true);
    const used = await this.activeCount(em, schoolId);
    if (used >= limit) {
      throw new ConflictException(`Student limit reached (${limit}). Ask the administrator to increase the limit`);
    }
  }

  private async assertSectionHasRoom(em: EntityManager, sectionId: string): Promise<void> {
    const rows = (await em.query(`SELECT capacity FROM sections WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`, [
      sectionId,
    ])) as { capacity: number }[];
    if (!rows.length) throw new BadRequestException('Section not found in this school');

    const used = (await em.query(
      `SELECT count(*)::int AS n FROM students WHERE section_id = $1 AND status = 'ACTIVE' AND deleted_at IS NULL`,
      [sectionId],
    )) as { n: number }[];
    if (used[0].n >= rows[0].capacity) {
      throw new ConflictException(`Section is full (capacity ${rows[0].capacity})`);
    }
  }

  // Har school ke liye alag ADM-0001, ADM-0002 ... (rollback hone par number waapis)
  private async nextAdmissionNo(em: EntityManager, schoolId: string): Promise<string> {
    for (let i = 0; i < 50; i++) {
      const rows = (await em.query(
        `INSERT INTO school_counters (school_id, name, value) VALUES ($1, 'admission_no', 1)
         ON CONFLICT (school_id, name) DO UPDATE SET value = school_counters.value + 1
         RETURNING value`,
        [schoolId],
      )) as { value: number }[];
      const candidate = `ADM-${String(rows[0].value).padStart(4, '0')}`;
      const taken = (await em.query(
        `SELECT 1 FROM students WHERE school_id = $1 AND admission_no = $2 AND deleted_at IS NULL`,
        [schoolId, candidate],
      )) as unknown[];
      if (!taken.length) return candidate; // manual number se takra jaye to agla try
    }
    throw new ConflictException('Could not generate an admission number, please enter one manually');
  }

  private async assertAreParents(em: EntityManager, userIds: string[]): Promise<void> {
    for (const userId of userIds) {
      const user = await em.findOne(User, { where: { id: userId }, select: { id: true, role: true } });
      if (!user || user.role !== Role.PARENT) throw new BadRequestException('Parent account not found in this school');
    }
  }

  private assertParentList(parents?: ParentLinkDto[]): void {
    if (parents && new Set(parents.map((p) => p.userId)).size !== parents.length) {
      throw new BadRequestException('The same parent is listed twice');
    }
  }

  private assertDates(dto: { dateOfBirth?: string | null; admissionDate?: string }): void {
    if (dto.dateOfBirth && dto.dateOfBirth > today()) throw new BadRequestException('dateOfBirth cannot be in the future');
    if (dto.admissionDate && dto.admissionDate > today()) {
      throw new BadRequestException('admissionDate cannot be in the future');
    }
  }

  private mapDbError(e: unknown): unknown {
    const { code, constraint } = pgErrorInfo(e);
    if (code === PG_UNIQUE_VIOLATION) {
      if (constraint === 'uq_student_parents_student_parent') {
        return new ConflictException('This parent is already linked to the student');
      }
      return new ConflictException('A student with this admission number already exists');
    }
    return e;
  }
}
