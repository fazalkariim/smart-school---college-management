import { ForbiddenException, Injectable } from '@nestjs/common';
import { ClsService, ClsStore } from 'nestjs-cls';
import { DataSource, EntityManager } from 'typeorm';
import { Role } from '../common/enums/role.enum';

export interface AppClsStore extends ClsStore {
  userId?: string;
  schoolId?: string;
  role?: string;
}

export interface TenantRunContext {
  schoolId?: string;
  isSuper?: boolean;
}

@Injectable()
export class TenantDbService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly cls: ClsService<AppClsStore>,
  ) {}

  // School ke andar kaam karne wale routes (principal/teacher) ke liye: token me school na ho to roko
  requireSchoolId(): string {
    const id = this.cls.get('schoolId');
    if (!id) throw new ForbiddenException('School context missing');
    return id;
  }

  // Request ke token se context lekar chalta hai
  run<T>(fn: (em: EntityManager) => Promise<T>): Promise<T> {
    return this.runWith(
      {
        schoolId: this.cls.get('schoolId'),
        isSuper: this.cls.get('role') === Role.SUPER_ADMIN,
      },
      fn,
    );
  }

  // Login/refresh jaise public routes ke liye, jahan context khud dena parta hai
  runWith<T>(ctx: TenantRunContext, fn: (em: EntityManager) => Promise<T>): Promise<T> {
    return this.dataSource.transaction(async (em) => {
      await em.query(
        `SELECT set_config('app.school_id', $1, true), set_config('app.is_super', $2, true)`,
        [ctx.schoolId ?? '', ctx.isSuper ? 'on' : 'off'],
      );
      return fn(em);
    });
  }
}