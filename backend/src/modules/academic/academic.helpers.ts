import { BadRequestException, ConflictException } from '@nestjs/common';
import { EntityManager, In } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { PG_FK_VIOLATION, PG_UNIQUE_VIOLATION, pgErrorInfo } from '../../common/utils/db-error';
import { User } from '../users/user.entity';

// Unique / FK violation ko saaf message wale 409 me badal deta hai
export function mapAcademicDbError(e: unknown, messages: Record<string, string>, fallback: string): unknown {
  const { code, constraint } = pgErrorInfo(e);
  if (code === PG_UNIQUE_VIOLATION || code === PG_FK_VIOLATION) {
    return new ConflictException((constraint && messages[constraint]) || fallback);
  }
  return e;
}

// Teacher usi school ka, TEACHER role wala aur active hona chahiye (RLS doosre school ke users dikhata hi nahi)
export async function assertActiveTeacher(em: EntityManager, teacherId: string): Promise<void> {
  const teacher = await em.findOne(User, {
    where: { id: teacherId, role: Role.TEACHER },
    select: { id: true, isActive: true },
  });
  if (!teacher) throw new BadRequestException('Teacher not found in this school');
  if (!teacher.isActive) throw new BadRequestException('Teacher account is inactive');
}

// id -> full name map (sections/assignments me naam dikhane ke liye; password fields kabhi select nahi hoti)
export async function userNameMap(em: EntityManager, ids: (string | null)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((x): x is string => !!x))];
  if (!unique.length) return new Map();
  const users = await em.find(User, { where: { id: In(unique) }, select: { id: true, fullName: true } });
  return new Map(users.map((u) => [u.id, u.fullName]));
}
