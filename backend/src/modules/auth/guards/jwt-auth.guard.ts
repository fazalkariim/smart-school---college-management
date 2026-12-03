import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { ClsService } from 'nestjs-cls';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';
import type { AppClsStore } from '../../../tenancy/tenant-db.service';
import { SchoolsService } from '../../schools/schools.service';
import { UserStatusService } from '../../users/user-status.service';
import type { JwtPayload } from '../jwt-payload.interface';

type AuthedRequest = Request & { user?: JwtPayload };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly cls: ClsService<AppClsStore>,
    private readonly schools: SchoolsService,
    private readonly userStatus: UserStatusService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const [type, token] = req.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) throw new UnauthorizedException();

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      });
    } catch {
      throw new UnauthorizedException();
    }

    // Suspended / inactive school ke users ka token foran band (cache ke saath, DB par bojh nahi)
    if (payload.schoolId && !(await this.schools.isActive(payload.schoolId))) {
      throw new ForbiddenException('School is not active');
    }

    // Deactivate kiye gaye user ka purana access token bhi foran band
    if (!(await this.userStatus.isActive(payload))) throw new UnauthorizedException('Account is deactivated');

    req.user = payload;
    this.cls.set('userId', payload.sub);
    this.cls.set('role', payload.role);
    this.cls.set('schoolId', payload.schoolId ?? undefined);
    return true;
  }
}
