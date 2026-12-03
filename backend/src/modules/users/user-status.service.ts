import { Injectable } from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { TenantDbService } from '../../tenancy/tenant-db.service';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { User } from './user.entity';

// Har request par DB na jana pade, is liye 30 second ka cache (school status jaisa)
const CACHE_TTL_MS = 30000;

@Injectable()
export class UserStatusService {
  private readonly cache = new Map<string, { active: boolean; expiresAt: number }>();

  constructor(private readonly tenantDb: TenantDbService) {}

  // JwtAuthGuard isse check karta hai: deactivate hua user purane access token se bhi andar na aa sake
  async isActive(payload: JwtPayload): Promise<boolean> {
    const hit = this.cache.get(payload.sub);
    if (hit && hit.expiresAt > Date.now()) return hit.active;

    const user = await this.tenantDb.runWith(
      { schoolId: payload.schoolId ?? undefined, isSuper: payload.role === Role.SUPER_ADMIN },
      (em) => em.findOne(User, { where: { id: payload.sub }, select: { id: true, isActive: true } }),
    );
    const active = !!user?.isActive;
    this.cache.set(payload.sub, { active, expiresAt: Date.now() + CACHE_TTL_MS });
    return active;
  }

  invalidate(userId: string): void {
    this.cache.delete(userId);
  }
}
