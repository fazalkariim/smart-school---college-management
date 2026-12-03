// TypeORM ka QueryFailedError PostgreSQL ka code/constraint driverError me rakhta hai
export interface PgErrorInfo {
  code?: string;
  constraint?: string;
}

export function pgErrorInfo(e: unknown): PgErrorInfo {
  const err = e as { code?: string; constraint?: string; driverError?: PgErrorInfo };
  return {
    code: err.driverError?.code ?? err.code,
    constraint: err.driverError?.constraint ?? err.constraint,
  };
}

export const PG_UNIQUE_VIOLATION = '23505';
export const PG_FK_VIOLATION = '23503';
