import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { createHash, randomUUID } from 'crypto';
import { FindOptionsWhere, IsNull, Repository } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { School, SchoolStatus } from '../schools/school.entity';
import { User } from '../users/user.entity';
import { TenantDbService, type TenantRunContext } from '../../tenancy/tenant-db.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly tenantDb: TenantDbService,
    @InjectRepository(School) private readonly schools: Repository<School>,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private ctxFor(schoolId: string | null): TenantRunContext {
    return { schoolId: schoolId ?? undefined, isSuper: schoolId === null };
  }

  private async assertSchoolActive(schoolId: string | null): Promise<void> {
    if (schoolId === null) return;
    const school = await this.schools.findOne({ where: { id: schoolId } });
    if (!school || school.status !== SchoolStatus.ACTIVE) {
      throw new UnauthorizedException('School is not active');
    }
  }

  // Frontend ko school ka naam chahiye (sidebar/header), isliye profile me school bhi jati hai.
  private async toProfile(u: User) {
    const school = u.schoolId
      ? await this.schools.findOne({ where: { id: u.schoolId }, select: { id: true, code: true, name: true } })
      : null;
    return {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      schoolId: u.schoolId,
      school: school ? { id: school.id, code: school.code, name: school.name } : null,
    };
  }

  private async issueTokens(user: User) {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, role: user.role, schoolId: user.schoolId },
      { secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'), expiresIn: '15m' },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, schoolId: user.schoolId },
      {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: '7d',
        jwtid: randomUUID(), // har refresh token unique, taake rotation hamesha kaam kare
      },
    );
    await this.tenantDb.runWith(this.ctxFor(user.schoolId), (em) =>
      em.getRepository(User).update(user.id, { refreshTokenHash: this.hashToken(refreshToken) }),
    );
    return { accessToken, refreshToken, user: await this.toProfile(user) };
  }

  async login(dto: LoginDto) {
    const invalid = new UnauthorizedException('Invalid credentials');

    let schoolId: string | null = null;
    if (dto.schoolCode) {
      const school = await this.schools.findOne({ where: { code: dto.schoolCode } });
      if (!school) throw invalid;
      schoolId = school.id;
    }

    const where: FindOptionsWhere<User> = schoolId
      ? { schoolId, email: dto.email }
      : { schoolId: IsNull(), email: dto.email, role: Role.SUPER_ADMIN };

    const user = await this.tenantDb.runWith(this.ctxFor(schoolId), (em) =>
      em.getRepository(User).findOne({ where }),
    );
    if (!user || !user.isActive) throw invalid;
    if (!(await argon2.verify(user.passwordHash, dto.password))) throw invalid;
    await this.assertSchoolActive(user.schoolId);

    return this.issueTokens(user);
  }

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) throw new UnauthorizedException();

    let payload: { sub: string; schoolId: string | null };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException();
    }

    const user = await this.tenantDb.runWith(this.ctxFor(payload.schoolId), (em) =>
      em.getRepository(User).findOne({ where: { id: payload.sub } }),
    );
    if (!user || !user.isActive || user.refreshTokenHash !== this.hashToken(refreshToken)) {
      throw new UnauthorizedException();
    }
    await this.assertSchoolActive(user.schoolId);

    return this.issueTokens(user); // naya refresh token (rotation)
  }

  async logout(userId: string, schoolId: string | null): Promise<void> {
    await this.tenantDb.runWith(this.ctxFor(schoolId), (em) =>
      em.getRepository(User).update(userId, { refreshTokenHash: null }),
    );
  }

  // Apna password badalna (har role). Naye tokens milte hain, baqi purane sessions refresh nahi ho sakte.
  async changePassword(userId: string, schoolId: string | null, dto: ChangePasswordDto) {
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from the current one');
    }
    const ctx = this.ctxFor(schoolId);
    const user = await this.tenantDb.runWith(ctx, (em) => em.getRepository(User).findOne({ where: { id: userId } }));
    if (!user || !user.isActive) throw new UnauthorizedException();
    if (!(await argon2.verify(user.passwordHash, dto.currentPassword))) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    const passwordHash = await argon2.hash(dto.newPassword);
    await this.tenantDb.runWith(ctx, (em) => em.getRepository(User).update(userId, { passwordHash }));
    const { accessToken, refreshToken } = await this.issueTokens(user);
    return { accessToken, refreshToken };
  }

  async me(userId: string) {
    const user = await this.tenantDb.run((em) =>
      em.getRepository(User).findOne({ where: { id: userId } }),
    );
    if (!user) throw new UnauthorizedException();
    return await this.toProfile(user);
  }
}