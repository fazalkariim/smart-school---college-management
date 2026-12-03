import { QueryRunner } from 'typeorm';

const TENANT_CONDITION = `
  school_id = NULLIF(current_setting('app.school_id', true), '')::uuid
  OR current_setting('app.is_super', true) = 'on'
`;

export async function enableTenantRls(qr: QueryRunner, table: string): Promise<void> {
  await qr.query(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY`);
  await qr.query(`ALTER TABLE "${table}" FORCE ROW LEVEL SECURITY`);
  await qr.query(
    `CREATE POLICY tenant_isolation ON "${table}"
     USING (${TENANT_CONDITION}) WITH CHECK (${TENANT_CONDITION})`,
  );
}

export async function disableTenantRls(qr: QueryRunner, table: string): Promise<void> {
  await qr.query(`DROP POLICY IF EXISTS tenant_isolation ON "${table}"`);
  await qr.query(`ALTER TABLE "${table}" NO FORCE ROW LEVEL SECURITY`);
  await qr.query(`ALTER TABLE "${table}" DISABLE ROW LEVEL SECURITY`);
}