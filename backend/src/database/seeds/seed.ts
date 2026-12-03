import 'dotenv/config';
import * as argon2 from 'argon2';
import { EntityManager, FindOptionsWhere, IsNull } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { School } from '../../modules/schools/school.entity';
import { User } from '../../modules/users/user.entity';
import dataSource from '../data-source';

// Sab demo users ka password. Production me SEED_PASSWORD env se badal dein.
const PASSWORD = process.env.SEED_PASSWORD ?? 'Admin@12345';

async function ensureSchool(em: EntityManager, code: string, name: string, slug: string) {
  const repo = em.getRepository(School);
  const found = await repo.findOne({ where: { code } });
  return found ?? repo.save(repo.create({ code, name, slug, studentLimit: 40 }));
}

async function ensureUser(
  em: EntityManager,
  hash: string,
  schoolId: string | null,
  email: string,
  fullName: string,
  role: Role,
) {
  const repo = em.getRepository(User);
  const where: FindOptionsWhere<User> = { email, schoolId: schoolId ?? IsNull() };
  const found = await repo.findOne({ where });
  return found ?? repo.save(repo.create({ schoolId, email, fullName, role, passwordHash: hash }));
}

async function main() {
  await dataSource.initialize();
  const hash = await argon2.hash(PASSWORD);

  await dataSource.transaction(async (em) => {
    // Seed Super Admin ki tarah chalta hai, taake RLS users table me insert rok na de
    await em.query(`SELECT set_config('app.is_super', 'on', true)`);

    await ensureUser(em, hash, null, 'superadmin@aybil.edu', 'Muhammad Bilal', Role.SUPER_ADMIN);

    const schools = [
      { code: 'SCH-0001', name: 'Al-Noor Public School', slug: 'alnoor', domain: 'alnoor.test' },
      { code: 'SCH-0002', name: 'Beaconlight Academy', slug: 'beaconlight', domain: 'beaconlight.test' },
    ];

    for (const s of schools) {
      const school = await ensureSchool(em, s.code, s.name, s.slug);
      await ensureUser(em, hash, school.id, `principal@${s.domain}`, `${s.name} Principal`, Role.PRINCIPAL);
      await ensureUser(em, hash, school.id, `teacher@${s.domain}`, `${s.name} Teacher`, Role.TEACHER);
      await ensureUser(em, hash, school.id, `parent@${s.domain}`, `${s.name} Parent`, Role.PARENT);
    }
  });

  console.log('Seed done. Password for all demo users:', PASSWORD);
  console.log('Super Admin : superadmin@aybil.edu (schoolCode khali)');
  console.log('School 1    : SCH-0001 -> principal@alnoor.test / teacher@alnoor.test / parent@alnoor.test');
  console.log('School 2    : SCH-0002 -> principal@beaconlight.test / teacher@beaconlight.test / parent@beaconlight.test');
  await dataSource.destroy();
}

main().catch(async (err) => {
  console.error(err);
  if (dataSource.isInitialized) await dataSource.destroy();
  process.exit(1);
});
