import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, In } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { TenantDbService } from '../../tenancy/tenant-db.service';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { assertActiveTeacher, mapAcademicDbError } from './academic.helpers';
import { ClassSubject } from './class-subject.entity';
import { SchoolClass } from './class.entity';
import {
  CreateTeachingAssignmentDto,
  ListTeachingAssignmentsQueryDto,
  UpdateTeachingAssignmentDto,
} from './dto/teaching.dto';
import { Section } from './section.entity';
import { Subject } from './subject.entity';
import { TeachingAssignment } from './teaching-assignment.entity';
import { loadTeacherScope } from './teacher-scope';

const ASSIGNMENT_ERRORS = {
  uq_teaching_section_subject: 'Is section me ye subject pehle se kisi teacher ko diya hua hai',
};

export interface AssignmentRow {
  id: string;
  sectionId: string;
  sectionName: string;
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
}

@Injectable()
export class TeachingService {
  constructor(private readonly tenantDb: TenantDbService) {}

  // ---------- class ke subjects ----------

  getClassSubjects(user: JwtPayload, classId: string) {
    return this.tenantDb.run(async (em) => {
      await this.assertClassVisible(em, user, classId);
      return this.subjectsOfClass(em, classId);
    });
  }

  // Poori list replace hoti hai. Jis subject ka teacher is class ke kisi section me laga ho use nahi hata sakte.
  async setClassSubjects(classId: string, subjectIds: string[]) {
    const schoolId = this.tenantDb.requireSchoolId();
    try {
      return await this.tenantDb.run(async (em) => {
        const cls = await em.findOne(SchoolClass, { where: { id: classId }, select: { id: true } });
        if (!cls) throw new NotFoundException('Class not found');

        if (subjectIds.length) {
          const found = await em.count(Subject, { where: { id: In(subjectIds) } });
          if (found !== subjectIds.length) throw new BadRequestException('One or more subjects do not exist in this school');
        }

        const current = await em.find(ClassSubject, { where: { classId } });
        const wanted = new Set(subjectIds);
        const removed = current.filter((c) => !wanted.has(c.subjectId));

        if (removed.length) {
          const inUse = (await em.query(
            `SELECT 1 FROM teaching_assignments ta JOIN sections s ON s.id = ta.section_id
              WHERE s.class_id = $1 AND s.deleted_at IS NULL AND ta.subject_id = ANY($2::uuid[]) LIMIT 1`,
            [classId, removed.map((r) => r.subjectId)],
          )) as unknown[];
          if (inUse.length) {
            throw new ConflictException('A teacher is still assigned to the subject being removed. Remove that assignment first');
          }
          await em.getRepository(ClassSubject).delete({ id: In(removed.map((r) => r.id)) });
        }

        const have = new Set(current.map((c) => c.subjectId));
        const repo = em.getRepository(ClassSubject);
        const toAdd = subjectIds.filter((id) => !have.has(id)).map((subjectId) => repo.create({ schoolId, classId, subjectId }));
        if (toAdd.length) await repo.save(toAdd);

        return this.subjectsOfClass(em, classId);
      });
    } catch (e) {
      throw mapAcademicDbError(e, {}, 'Subjects could not be saved');
    }
  }

  // ---------- teaching assignments ----------

  async createAssignment(dto: CreateTeachingAssignmentDto) {
    const schoolId = this.tenantDb.requireSchoolId();
    try {
      return await this.tenantDb.run(async (em) => {
        const section = await em.findOne(Section, { where: { id: dto.sectionId } });
        if (!section) throw new NotFoundException('Section not found');
        const subject = await em.findOne(Subject, { where: { id: dto.subjectId }, select: { id: true } });
        if (!subject) throw new NotFoundException('Subject not found');

        const inClass = await em.count(ClassSubject, { where: { classId: section.classId, subjectId: dto.subjectId } });
        if (!inClass) throw new BadRequestException('This subject is not taught in the class of this section. Add it to the class subjects first');

        await assertActiveTeacher(em, dto.teacherId);

        const repo = em.getRepository(TeachingAssignment);
        const saved = await repo.save(
          repo.create({ schoolId, sectionId: dto.sectionId, subjectId: dto.subjectId, teacherId: dto.teacherId }),
        );
        return this.oneRow(em, saved.id);
      });
    } catch (e) {
      throw mapAcademicDbError(e, ASSIGNMENT_ERRORS, 'Assignment could not be saved');
    }
  }

  // Principal: filters ke hisab se. Teacher: hamesha sirf apni assignments.
  listAssignments(user: JwtPayload, q: ListTeachingAssignmentsQueryDto) {
    const teacherId = user.role === Role.TEACHER ? user.sub : (q.teacherId ?? null);
    return this.tenantDb.run((em) => this.queryRows(em, { classId: q.classId ?? null, sectionId: q.sectionId ?? null, teacherId }));
  }

  async updateAssignment(id: string, dto: UpdateTeachingAssignmentDto) {
    return this.tenantDb.run(async (em) => {
      const repo = em.getRepository(TeachingAssignment);
      const assignment = await repo.findOne({ where: { id } });
      if (!assignment) throw new NotFoundException('Assignment not found');
      await assertActiveTeacher(em, dto.teacherId);
      assignment.teacherId = dto.teacherId;
      await repo.save(assignment);
      return this.oneRow(em, id);
    });
  }

  async removeAssignment(id: string) {
    await this.tenantDb.run(async (em) => {
      const res = await em.getRepository(TeachingAssignment).delete({ id });
      if (!res.affected) throw new NotFoundException('Assignment not found');
    });
    return { deleted: true };
  }

  // ---------- helpers ----------

  private async assertClassVisible(em: EntityManager, user: JwtPayload, classId: string): Promise<void> {
    const cls = await em.findOne(SchoolClass, { where: { id: classId }, select: { id: true } });
    if (!cls) throw new NotFoundException('Class not found');
    if (user.role === Role.TEACHER) {
      const scope = await loadTeacherScope(em, user.sub);
      if (!scope.classIds.includes(classId)) throw new NotFoundException('Class not found');
    }
  }

  private async subjectsOfClass(em: EntityManager, classId: string): Promise<Subject[]> {
    const links = await em.find(ClassSubject, { where: { classId } });
    if (!links.length) return [];
    return em.find(Subject, { where: { id: In(links.map((l) => l.subjectId)) }, order: { name: 'ASC' } });
  }

  private async oneRow(em: EntityManager, id: string): Promise<AssignmentRow> {
    const rows = await this.queryRows(em, { id });
    return rows[0];
  }

  private queryRows(
    em: EntityManager,
    f: { id?: string; classId?: string | null; sectionId?: string | null; teacherId?: string | null },
  ): Promise<AssignmentRow[]> {
    return em.query(
      `SELECT ta.id,
              ta.section_id  AS "sectionId",  s.name   AS "sectionName",
              s.class_id     AS "classId",    c.name   AS "className",
              ta.subject_id  AS "subjectId",  sub.name AS "subjectName",
              ta.teacher_id  AS "teacherId",  u.full_name AS "teacherName"
         FROM teaching_assignments ta
         JOIN sections s  ON s.id = ta.section_id AND s.deleted_at IS NULL
         JOIN classes c   ON c.id = s.class_id
         JOIN subjects sub ON sub.id = ta.subject_id
         JOIN users u     ON u.id = ta.teacher_id
        WHERE ($1::uuid IS NULL OR ta.id = $1)
          AND ($2::uuid IS NULL OR s.class_id = $2)
          AND ($3::uuid IS NULL OR ta.section_id = $3)
          AND ($4::uuid IS NULL OR ta.teacher_id = $4)
        ORDER BY c.sort_order, c.name, s.name, sub.name`,
      [f.id ?? null, f.classId ?? null, f.sectionId ?? null, f.teacherId ?? null],
    ) as Promise<AssignmentRow[]>;
  }
}
