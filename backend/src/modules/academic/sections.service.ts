import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, FindOptionsWhere, In } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { TenantDbService } from '../../tenancy/tenant-db.service';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { rejectNulls } from '../../common/utils/patch';
import { assertActiveTeacher, mapAcademicDbError, userNameMap } from './academic.helpers';
import { SchoolClass } from './class.entity';
import { CreateSectionDto, UpdateSectionDto } from './dto/section.dto';
import { Section } from './section.entity';
import { TeachingAssignment } from './teaching-assignment.entity';
import { loadTeacherScope } from './teacher-scope';

const SECTION_ERRORS = { uq_sections_class_name: 'A section with this name already exists in this class' };

@Injectable()
export class SectionsService {
  constructor(private readonly tenantDb: TenantDbService) {}

  async create(classId: string, dto: CreateSectionDto) {
    const schoolId = this.tenantDb.requireSchoolId();
    try {
      return await this.tenantDb.run(async (em) => {
        const cls = await em.findOne(SchoolClass, { where: { id: classId }, select: { id: true } });
        if (!cls) throw new NotFoundException('Class not found');
        if (dto.classTeacherId) await assertActiveTeacher(em, dto.classTeacherId);

        const repo = em.getRepository(Section);
        const section = await repo.save(
          repo.create({
            schoolId,
            classId,
            name: dto.name,
            capacity: dto.capacity ?? 40,
            classTeacherId: dto.classTeacherId ?? null,
          }),
        );
        return this.withTeacherName(em, section);
      });
    } catch (e) {
      throw mapAcademicDbError(e, SECTION_ERRORS, 'Section could not be saved');
    }
  }

  listByClass(user: JwtPayload, classId: string) {
    return this.tenantDb.run(async (em) => {
      const cls = await em.findOne(SchoolClass, { where: { id: classId }, select: { id: true } });
      if (!cls) throw new NotFoundException('Class not found');

      let where: FindOptionsWhere<Section> = { classId };
      if (user.role === Role.TEACHER) {
        const scope = await loadTeacherScope(em, user.sub);
        if (!scope.classIds.includes(classId)) throw new NotFoundException('Class not found');
        where = { classId, id: In(scope.sectionIds) };
      }
      const sections = await em.find(Section, { where, order: { name: 'ASC' } });
      const names = await userNameMap(
        em,
        sections.map((s) => s.classTeacherId),
      );
      const counts = await this.activeStudentCounts(
        em,
        sections.map((s) => s.id),
      );
      return sections.map((s) =>
        Object.assign({}, s, {
          classTeacherName: s.classTeacherId ? (names.get(s.classTeacherId) ?? null) : null,
          studentCount: counts.get(s.id) ?? 0,
        }),
      );
    });
  }

  findOne(user: JwtPayload, id: string) {
    return this.tenantDb.run(async (em) => {
      const section = await this.mustFind(em, id);
      if (user.role === Role.TEACHER) {
        const scope = await loadTeacherScope(em, user.sub);
        if (!scope.sectionIds.includes(id)) throw new NotFoundException('Section not found');
      }
      return this.withTeacherName(em, section);
    });
  }

  async update(id: string, dto: UpdateSectionDto) {
    rejectNulls(dto, ['name', 'capacity']);
    try {
      return await this.tenantDb.run(async (em) => {
        const section = await this.mustFind(em, id);
        if (dto.name !== undefined) section.name = dto.name;
        if (dto.capacity !== undefined) {
          const used = (await this.activeStudentCounts(em, [id])).get(id) ?? 0;
          if (dto.capacity < used) {
            throw new ConflictException(`Section already has ${used} active students, capacity cannot be lower`);
          }
          section.capacity = dto.capacity;
        }
        if (dto.classTeacherId !== undefined) {
          if (dto.classTeacherId) await assertActiveTeacher(em, dto.classTeacherId);
          section.classTeacherId = dto.classTeacherId;
        }
        const saved = await em.getRepository(Section).save(section);
        return this.withTeacherName(em, saved);
      });
    } catch (e) {
      throw mapAcademicDbError(e, SECTION_ERRORS, 'Section could not be saved');
    }
  }

  async remove(id: string) {
    await this.tenantDb.run(async (em) => {
      const section = await this.mustFind(em, id);
      const students = (await em.query(
        `SELECT count(*)::int AS n FROM students WHERE section_id = $1 AND deleted_at IS NULL`,
        [id],
      )) as { n: number }[];
      if (students[0].n > 0) {
        throw new ConflictException('Section still has students. Move them to another section first');
      }
      // Section ke teaching assignments section ke saath hat jate hain
      await em.getRepository(TeachingAssignment).delete({ sectionId: id });
      await em.getRepository(Section).softRemove(section);
    });
    return { deleted: true };
  }

  // ---------- helpers ----------

  // Section me ACTIVE students ki ginti (section id -> count)
  async activeStudentCounts(em: EntityManager, sectionIds: string[]): Promise<Map<string, number>> {
    if (!sectionIds.length) return new Map();
    const rows = (await em.query(
      `SELECT section_id, count(*)::int AS n FROM students
        WHERE section_id = ANY($1::uuid[]) AND status = 'ACTIVE' AND deleted_at IS NULL GROUP BY section_id`,
      [sectionIds],
    )) as { section_id: string; n: number }[];
    return new Map(rows.map((r) => [r.section_id, r.n]));
  }

  private async mustFind(em: EntityManager, id: string): Promise<Section> {
    const section = await em.findOne(Section, { where: { id } });
    if (!section) throw new NotFoundException('Section not found');
    return section;
  }

  private async withTeacherName(em: EntityManager, section: Section) {
    const names = await userNameMap(em, [section.classTeacherId]);
    return Object.assign({}, section, {
      classTeacherName: section.classTeacherId ? (names.get(section.classTeacherId) ?? null) : null,
    });
  }
}
