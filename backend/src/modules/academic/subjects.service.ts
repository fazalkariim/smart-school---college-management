import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, ILike } from 'typeorm';
import { TenantDbService } from '../../tenancy/tenant-db.service';
import { rejectNulls } from '../../common/utils/patch';
import { mapAcademicDbError } from './academic.helpers';
import { ClassSubject } from './class-subject.entity';
import { CreateSubjectDto, UpdateSubjectDto } from './dto/subject.dto';
import { Subject } from './subject.entity';
import { TeachingAssignment } from './teaching-assignment.entity';

const SUBJECT_ERRORS = {
  uq_subjects_school_name: 'A subject with this name already exists',
  uq_subjects_school_code: 'A subject with this code already exists',
};

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class SubjectsService {
  constructor(private readonly tenantDb: TenantDbService) {}

  async create(dto: CreateSubjectDto) {
    const schoolId = this.tenantDb.requireSchoolId();
    try {
      return await this.tenantDb.run((em) => {
        const repo = em.getRepository(Subject);
        return repo.save(repo.create({ schoolId, name: dto.name, code: dto.code ?? null }));
      });
    } catch (e) {
      throw mapAcademicDbError(e, SUBJECT_ERRORS, 'Subject could not be saved');
    }
  }

  list(search?: string) {
    const term = search?.trim();
    return this.tenantDb.run((em) =>
      em.find(Subject, {
        where: term
          ? [{ name: ILike(`%${escapeLike(term)}%`) }, { code: ILike(`%${escapeLike(term)}%`) }]
          : {},
        order: { name: 'ASC' },
      }),
    );
  }

  findOne(id: string) {
    return this.tenantDb.run((em) => this.mustFind(em, id));
  }

  async update(id: string, dto: UpdateSubjectDto) {
    rejectNulls(dto, ['name']);
    try {
      return await this.tenantDb.run(async (em) => {
        const subject = await this.mustFind(em, id);
        if (dto.name !== undefined) subject.name = dto.name;
        if (dto.code !== undefined) subject.code = dto.code;
        return em.getRepository(Subject).save(subject);
      });
    } catch (e) {
      throw mapAcademicDbError(e, SUBJECT_ERRORS, 'Subject could not be saved');
    }
  }

  async remove(id: string) {
    await this.tenantDb.run(async (em) => {
      const subject = await this.mustFind(em, id);
      const inClasses = await em.count(ClassSubject, { where: { subjectId: id } });
      const inTeaching = await em.count(TeachingAssignment, { where: { subjectId: id } });
      if (inClasses > 0 || inTeaching > 0) {
        throw new ConflictException('This subject is used by one or more classes. Remove it from them first');
      }
      await em.getRepository(Subject).softRemove(subject);
    });
    return { deleted: true };
  }

  private async mustFind(em: EntityManager, id: string): Promise<Subject> {
    const subject = await em.findOne(Subject, { where: { id } });
    if (!subject) throw new NotFoundException('Subject not found');
    return subject;
  }
}
