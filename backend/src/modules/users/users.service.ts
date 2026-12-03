import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { EntityManager, FindOptionsWhere, ILike } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { PG_UNIQUE_VIOLATION, pgErrorInfo } from '../../common/utils/db-error';
import { rejectNulls } from '../../common/utils/patch';
import { TenantDbService } from '../../tenancy/tenant-db.service';
import { CreateUserDto, MANAGEABLE_ROLES } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { ResetPasswordDto, SetUserStatusDto, UpdateUserDto } from './dto/update-user.dto';
import { UserStatusService } from './user-status.service';
import { User } from './user.entity';

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&');

// Password / token hash kabhi response me nahi jate
const SAFE_SELECT = { id: true, email: true, fullName: true, role: true, isActive: true, createdAt: true } as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly tenantDb: TenantDbService,
    private readonly status: UserStatusService,
  ) {}

  // Principal ke school ke users (RLS ki wajah se doosre school ka koi user aa hi nahi sakta).
  list(q: ListUsersQueryDto) {
    const term = q.search?.trim();
    const base: FindOptionsWhere<User> = {
      ...(q.role ? { role: q.role } : {}),
      ...(q.isActive !== undefined ? { isActive: q.isActive } : {}),
    };
    const where: FindOptionsWhere<User> | FindOptionsWhere<User>[] = term
      ? (['fullName', 'email'] as const).map((f) => ({ ...base, [f]: ILike(`%${escapeLike(term)}%`) }) as FindOptionsWhere<User>)
      : base;

    return this.tenantDb.run(async (em) => {
      const [items, total] = await em.findAndCount(User, {
        where,
        select: SAFE_SELECT,
        order: { fullName: 'ASC' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      });
      return { items, total, page: q.page, limit: q.limit };
    });
  }

  findOne(id: string) {
    return this.tenantDb.run((em) => this.mustFind(em, id));
  }

  async create(dto: CreateUserDto) {
    const schoolId = this.tenantDb.requireSchoolId();
    const passwordHash = await argon2.hash(dto.password);
    try {
      return await this.tenantDb.run(async (em) => {
        const repo = em.getRepository(User);
        const user = await repo.save(
          repo.create({ schoolId, email: dto.email, fullName: dto.fullName, role: dto.role, passwordHash }),
        );
        return this.toSafe(user);
      });
    } catch (e) {
      throw this.mapUnique(e);
    }
  }

  async update(id: string, dto: UpdateUserDto) {
    rejectNulls(dto, ['fullName', 'email']);
    try {
      return await this.tenantDb.run(async (em) => {
        const user = await this.mustFindManageable(em, id);
        if (dto.fullName !== undefined) user.fullName = dto.fullName;
        if (dto.email !== undefined) user.email = dto.email;
        return this.toSafe(await em.getRepository(User).save(user));
      });
    } catch (e) {
      throw this.mapUnique(e);
    }
  }

  async setStatus(id: string, dto: SetUserStatusDto) {
    const result = await this.tenantDb.run(async (em) => {
      const user = await this.mustFindManageable(em, id);
      user.isActive = dto.isActive;
      // Band karte waqt refresh token bhi khatam: naya access token nahi ban sakta
      if (!dto.isActive) user.refreshTokenHash = null;
      return this.toSafe(await em.getRepository(User).save(user));
    });
    this.status.invalidate(id);
    return result;
  }

  async resetPassword(id: string, dto: ResetPasswordDto) {
    const passwordHash = await argon2.hash(dto.newPassword);
    await this.tenantDb.run(async (em) => {
      const user = await this.mustFindManageable(em, id);
      user.passwordHash = passwordHash;
      user.refreshTokenHash = null; // purane sessions refresh nahi ho sakte
      await em.getRepository(User).save(user);
    });
    return { success: true };
  }

  // ---------- helpers ----------

  private async mustFind(em: EntityManager, id: string) {
    const user = await em.findOne(User, { where: { id }, select: SAFE_SELECT });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  // Sirf Teacher / Parent ko principal manage kar sakta hai
  private async mustFindManageable(em: EntityManager, id: string): Promise<User> {
    const user = await em.findOne(User, { where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (!(MANAGEABLE_ROLES as readonly Role[]).includes(user.role)) {
      throw new ForbiddenException('Only teacher and parent accounts can be managed here');
    }
    return user;
  }

  private toSafe(u: User) {
    return { id: u.id, email: u.email, fullName: u.fullName, role: u.role, isActive: u.isActive, createdAt: u.createdAt };
  }

  private mapUnique(e: unknown): unknown {
    const { code } = pgErrorInfo(e);
    if (code === PG_UNIQUE_VIOLATION) return new ConflictException('A user with this email already exists in this school');
    return e;
  }
}
