import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, FindOptionsWhere, In } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { TenantDbService } from '../../tenancy/tenant-db.service';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { rejectNulls } from '../../common/utils/patch';
import { mapAcademicDbError, userNameMap } from './academic.helpers';
import { ClassSubject } from './class-subject.entity';
import { SchoolClass } from './class.entity';
import { CreateClassDto, UpdateClassDto } from './dto/class.dto';
import { Section } from './section.entity';
import { Subject } from './subject.entity';
import { loadTeacherScope } from './teacher-scope';

const CLASS_ERRORS = { uq_classes_school_name: 'A class with this name already exists' };

@Injectable()
export class ClassesService {
  constructor(private readonly tenantDb: TenantDbService) {}

  async create(dto: CreateClassDto) {
    const schoolId = this.tenantDb.requireSchoolId();
    try {
      return await this.tenantDb.run((em) => {
        const repo = em.getRepository(SchoolClass);
        return repo.save(repo.create({ schoolId, name: dto.name, sortOrder: dto.sortOrder ?? 0 }));
      });
    } catch (e) {
      throw mapAcademicDbError(e, CLASS_ERRORS, 'Class could not be saved');
    }
  }

  // Principal: saari classes. Teacher: sirf apni (jahan parhata hai ya class teacher hai)
  list(user: JwtPayload) {
    return this.tenantDb.run(async (em) => {
      const order = { sortOrder: 'ASC', name: 'ASC' } as const;
      if (user.role !== Role.TEACHER) return em.find(SchoolClass, { order });
      const scope = await loadTeacherScope(em, user.sub);
      if (!scope.classIds.length) return [];
      return em.find(SchoolClass, { where: { id: In(scope.classIds) }, order });
    });
  }

  // Class + uske sections + subjects
  findOne(user: JwtPayload, id: string) {
    return this.tenantDb.run(async (em) => {
      const cls = await this.loadVisible(em, user, id);

      let sectionWhere: FindOptionsWhere<Section> = { classId: id };
      if (user.role === Role.TEACHER) {
        const scope = await loadTeacherScope(em, user.sub);
        sectionWhere = { classId: id, id: In(scope.sectionIds) };
      }
      const sections = await em.find(Section, { where: sectionWhere, order: { name: 'ASC' } });
      const names = await userNameMap(
        em,
        sections.map((s) => s.classTeacherId),
      );

      const countRows = sections.length
        ? ((await em.query(
            `SELECT section_id, count(*)::int AS n FROM students
              WHERE section_id = ANY($1::uuid[]) AND status = 'ACTIVE' AND deleted_at IS NULL GROUP BY section_id`,
            [sections.map((s) => s.id)],
          )) as { section_id: string; n: number }[])
        : [];
      const counts = new Map(countRows.map((r) => [r.section_id, r.n]));

      const links = await em.find(ClassSubject, { where: { classId: id } });
      const subjects = links.length
        ? await em.find(Subject, { where: { id: In(links.map((l) => l.subjectId)) }, order: { name: 'ASC' } })
        : [];

      // Entity ko plain object me badal kar sections aur subjects jodte hain
      return Object.assign({}, cls, {
        sections: sections.map((s) =>
          Object.assign({}, s, {
            classTeacherName: s.classTeacherId ? (names.get(s.classTeacherId) ?? null) : null,
            studentCount: counts.get(s.id) ?? 0,
          }),
        ),
        subjects,
      });
    });
  }

  async update(id: string, dto: UpdateClassDto) {
    rejectNulls(dto, ['name', 'sortOrder']);
    try {
      return await this.tenantDb.run(async (em) => {
        const cls = await this.mustFind(em, id);
        if (dto.name !== undefined) cls.name = dto.name;
        if (dto.sortOrder !== undefined) cls.sortOrder = dto.sortOrder;
        return em.getRepository(SchoolClass).save(cls);
      });
    } catch (e) {
      throw mapAcademicDbError(e, CLASS_ERRORS, 'Class could not be saved');
    }
  }

  async remove(id: string) {
    await this.tenantDb.run(async (em) => {
      const cls = await this.mustFind(em, id);
      const sections = await em.count(Section, { where: { classId: id } });
      if (sections > 0) throw new ConflictException('Is class ke sections maujood hain. Pehle sections delete karein');
      // Class ke subjects ki mapping class ke saath hat jati hai
      await em.getRepository(ClassSubject).delete({ classId: id });
      await em.getRepository(SchoolClass).softRemove(cls);
    });
    return { deleted: true };
  }

  // ---------- helpers ----------

  private async mustFind(em: EntityManager, id: string): Promise<SchoolClass> {
    const cls = await em.findOne(SchoolClass, { where: { id } });
    if (!cls) throw new NotFoundException('Class not found');
    return cls;
  }

  // Teacher ke liye apni scope se bahar ki class "not found" dikhti hai
  private async loadVisible(em: EntityManager, user: JwtPayload, id: string): Promise<SchoolClass> {
    const cls = await this.mustFind(em, id);
    if (user.role === Role.TEACHER) {
      const scope = await loadTeacherScope(em, user.sub);
      if (!scope.classIds.includes(id)) throw new NotFoundException('Class not found');
    }
    return cls;
  }
}
