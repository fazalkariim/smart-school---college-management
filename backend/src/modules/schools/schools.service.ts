import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { EntityManager, FindOptionsWhere, ILike, Repository } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { rejectNulls } from '../../common/utils/patch';
import { TenantDbService } from '../../tenancy/tenant-db.service';
import { ResetPasswordDto, SetUserStatusDto, UpdateUserDto } from '../users/dto/update-user.dto';
import { UserStatusService } from '../users/user-status.service';
import { User } from '../users/user.entity';
import { ChangeSchoolStatusDto } from './dto/change-status.dto';
import { CreatePrincipalDto } from './dto/create-principal.dto';
import { CreateSchoolDto } from './dto/create-school.dto';
import { ListSchoolsQueryDto } from './dto/list-schools-query.dto';
import { UpdateSchoolDto } from './dto/update-school.dto';
import { School, SchoolStatus } from './school.entity';

// Suspended school ka check har request par DB se na ho, is liye 30 second ka cache
const STATUS_CACHE_TTL_MS = 30000;

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class SchoolsService {
  private readonly statusCache = new Map<string, { active: boolean; expiresAt: number }>();

  constructor(
    @InjectRepository(School) private readonly schools: Repository<School>,
    private readonly tenantDb: TenantDbService,
    private readonly userStatus: UserStatusService,
  ) {}

  // ---------- JwtAuthGuard ke liye ----------

  async isActive(schoolId: string): Promise<boolean> {
    const hit = this.statusCache.get(schoolId);
    if (hit && hit.expiresAt > Date.now()) return hit.active;

    const school = await this.schools.findOne({ where: { id: schoolId }, select: { id: true, status: true } });
    const active = school?.status === SchoolStatus.ACTIVE;
    this.statusCache.set(schoolId, { active, expiresAt: Date.now() + STATUS_CACHE_TTL_MS });
    return active;
  }

  // ---------- Super Admin ----------

  async create(dto: CreateSchoolDto) {
    if (dto.slug) await this.assertSlugFree(dto.slug);

    try {
      return await this.tenantDb.run(async (em) => {
        // Unique School ID: SCH-0003, SCH-0004 ... (database sequence se)
        const rows = (await em.query(`SELECT nextval('school_code_seq') AS n`)) as { n: string }[];
        const code = `SCH-${String(rows[0].n).padStart(4, '0')}`;

        const repo = em.getRepository(School);
        const school = await repo.save(
          repo.create({
            code,
            name: dto.name,
            slug: dto.slug,
            studentLimit: dto.studentLimit ?? 40,
            monthlyRent: String(dto.monthlyRent ?? 0),
            yearlyRent: String(dto.yearlyRent ?? 0),
            branding: dto.branding ?? {},
            premiumFeatures: this.cleanFeatures(dto.premiumFeatures),
          }),
        );

        const principal = dto.principal ? await this.insertPrincipal(em, school.id, dto.principal) : null;
        return { school, principal };
      });
    } catch (e) {
      throw this.mapUniqueViolation(e);
    }
  }

  async list(q: ListSchoolsQueryDto) {
    const status = q.status ? { status: q.status } : {};
    const term = q.search?.trim();

    const where: FindOptionsWhere<School> | FindOptionsWhere<School>[] = term
      ? (['name', 'code', 'slug'] as const).map(
          (field) => ({ ...status, [field]: ILike(`%${escapeLike(term)}%`) }) as FindOptionsWhere<School>,
        )
      : status;

    const [items, total] = await this.schools.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    });
    // Har school ke active students ek hi query me (N+1 se bachne ke liye)
    const counts = await this.activeStudentCounts(items.map((s) => s.id));
    const withUsage = items.map((s) => Object.assign({}, s, { activeStudents: counts.get(s.id) ?? 0 }));
    return { items: withUsage, total, page: q.page, limit: q.limit };
  }

  async findOne(id: string): Promise<School> {
    const school = await this.schools.findOne({ where: { id } });
    if (!school) throw new NotFoundException('School not found');
    return school;
  }

  async update(id: string, dto: UpdateSchoolDto) {
    rejectNulls(dto, ['name', 'studentLimit', 'monthlyRent', 'yearlyRent']);
    const school = await this.findOne(id);

    if (dto.slug && dto.slug !== school.slug) await this.assertSlugFree(dto.slug, id);

    // Limit current active students se kam nahi ho sakti
    if (dto.studentLimit !== undefined) {
      const used = await this.activeStudentCount(id);
      if (dto.studentLimit < used) {
        throw new ConflictException(`Student limit cannot be lower than the current active students (${used})`);
      }
    }

    if (dto.name !== undefined) school.name = dto.name;
    if (dto.slug !== undefined) school.slug = dto.slug;
    if (dto.studentLimit !== undefined) school.studentLimit = dto.studentLimit;
    if (dto.monthlyRent !== undefined) school.monthlyRent = String(dto.monthlyRent);
    if (dto.yearlyRent !== undefined) school.yearlyRent = String(dto.yearlyRent);
    // branding aur premiumFeatures merge hote hain (poora replace nahi)
    if (dto.branding) school.branding = { ...school.branding, ...dto.branding };
    if (dto.premiumFeatures) {
      school.premiumFeatures = { ...school.premiumFeatures, ...this.cleanFeatures(dto.premiumFeatures) };
    }

    try {
      return await this.schools.save(school);
    } catch (e) {
      throw this.mapUniqueViolation(e);
    }
  }

  // Super Admin: school ki limit aur kitni use hui
  async getUsage(id: string) {
    const school = await this.findOne(id);
    const activeStudents = await this.activeStudentCount(id);
    return {
      studentLimit: school.studentLimit,
      activeStudents,
      remaining: Math.max(school.studentLimit - activeStudents, 0),
    };
  }

  async setStatus(id: string, dto: ChangeSchoolStatusDto) {
    const school = await this.findOne(id);
    school.status = dto.status;
    await this.schools.save(school);
    this.statusCache.delete(id);

    if (dto.status !== SchoolStatus.ACTIVE) {
      // Refresh tokens band: naya access token nahi ban sakta. Purane access tokens guard rok deta hai.
      await this.tenantDb.run((em) => em.getRepository(User).update({ schoolId: id }, { refreshTokenHash: null }));
    }
    return school;
  }

  async listPrincipals(schoolId: string) {
    await this.findOne(schoolId);
    const users = await this.tenantDb.run((em) =>
      em.getRepository(User).find({ where: { schoolId, role: Role.PRINCIPAL }, order: { createdAt: 'ASC' } }),
    );
    return users.map((u) => this.toPrincipal(u));
  }

  async addPrincipal(schoolId: string, dto: CreatePrincipalDto) {
    await this.findOne(schoolId);
    try {
      return await this.tenantDb.run((em) => this.insertPrincipal(em, schoolId, dto));
    } catch (e) {
      throw this.mapUniqueViolation(e);
    }
  }

  async updatePrincipal(schoolId: string, userId: string, dto: UpdateUserDto) {
    rejectNulls(dto, ['fullName', 'email']);
    try {
      return await this.tenantDb.run(async (em) => {
        const user = await this.mustFindPrincipal(em, schoolId, userId);
        if (dto.fullName !== undefined) user.fullName = dto.fullName;
        if (dto.email !== undefined) user.email = dto.email;
        return this.toPrincipal(await em.getRepository(User).save(user));
      });
    } catch (e) {
      throw this.mapUniqueViolation(e);
    }
  }

  async setPrincipalStatus(schoolId: string, userId: string, dto: SetUserStatusDto) {
    const result = await this.tenantDb.run(async (em) => {
      const user = await this.mustFindPrincipal(em, schoolId, userId);
      user.isActive = dto.isActive;
      // Band karte waqt refresh token bhi khatam: naya access token nahi ban sakta
      if (!dto.isActive) user.refreshTokenHash = null;
      return this.toPrincipal(await em.getRepository(User).save(user));
    });
    this.userStatus.invalidate(userId);
    return result;
  }

  async resetPrincipalPassword(schoolId: string, userId: string, dto: ResetPasswordDto) {
    const passwordHash = await argon2.hash(dto.newPassword);
    await this.tenantDb.run(async (em) => {
      const user = await this.mustFindPrincipal(em, schoolId, userId);
      user.passwordHash = passwordHash;
      user.refreshTokenHash = null; // purane sessions refresh nahi ho sakte
      await em.getRepository(User).save(user);
    });
    return { success: true };
  }

  // ---------- helpers ----------

  // Super Admin ke context me RLS sab schools dikhati hai, is liye school_id aur role dono se filter
  private async mustFindPrincipal(em: EntityManager, schoolId: string, userId: string): Promise<User> {
    const user = await em.findOne(User, { where: { id: userId, schoolId, role: Role.PRINCIPAL } });
    if (!user) throw new NotFoundException('Principal not found');
    return user;
  }

  // Super Admin ke context me RLS sab schools ki rows dikhati hai, is liye school_id se filter zaroori hai
  private async activeStudentCount(schoolId: string): Promise<number> {
    const rows = await this.tenantDb.run(
      (em) =>
        em.query(
          `SELECT count(*)::int AS n FROM students WHERE school_id = $1 AND status = 'ACTIVE' AND deleted_at IS NULL`,
          [schoolId],
        ) as Promise<{ n: number }[]>,
    );
    return rows[0].n;
  }

  private async activeStudentCounts(schoolIds: string[]): Promise<Map<string, number>> {
    if (!schoolIds.length) return new Map();
    const rows = await this.tenantDb.run(
      (em) =>
        em.query(
          `SELECT school_id AS "schoolId", count(*)::int AS n FROM students
            WHERE school_id = ANY($1::uuid[]) AND status = 'ACTIVE' AND deleted_at IS NULL
            GROUP BY school_id`,
          [schoolIds],
        ) as Promise<{ schoolId: string; n: number }[]>,
    );
    return new Map(rows.map((r) => [r.schoolId, r.n]));
  }

  private async insertPrincipal(em: EntityManager, schoolId: string, dto: CreatePrincipalDto) {
    const repo = em.getRepository(User);
    const user = await repo.save(
      repo.create({
        schoolId,
        email: dto.email,
        fullName: dto.fullName,
        role: Role.PRINCIPAL,
        passwordHash: await argon2.hash(dto.password),
      }),
    );
    return this.toPrincipal(user);
  }

  private toPrincipal(u: User) {
    return { id: u.id, email: u.email, fullName: u.fullName, isActive: u.isActive };
  }

  private async assertSlugFree(slug: string, exceptId?: string): Promise<void> {
    const found = await this.schools.findOne({ where: { slug }, select: { id: true } });
    if (found && found.id !== exceptId) throw new ConflictException('Slug already in use');
  }

  // Sirf boolean flags rakhta hai, taake premiumFeatures me kachra na aaye
  private cleanFeatures(input?: Record<string, unknown>): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(input ?? {}).slice(0, 100)) {
      if (typeof value === 'boolean' && /^[a-zA-Z0-9_.-]{1,50}$/.test(key)) out[key] = value;
    }
    return out;
  }

  private mapUniqueViolation(e: unknown): unknown {
    const err = e as { code?: string; constraint?: string; driverError?: { code?: string; constraint?: string } };
    const code = err.driverError?.code ?? err.code;
    const constraint = err.driverError?.constraint ?? err.constraint ?? '';
    if (code !== '23505') return e;
    if (constraint === 'uq_users_school_email') {
      return new ConflictException('A user with this email already exists in this school');
    }
    return new ConflictException('School slug or code already exists');
  }
}
