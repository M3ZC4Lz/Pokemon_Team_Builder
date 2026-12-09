// การเชื่อมต่อ Postgres ของ service layer (Bun.sql — ไม่ต้องเพิ่ม dependency)
// ค่า default ตรงกับ scripts/db-local.sh (port 55432, db/user champs)

import { SQL } from 'bun';

export interface DbConfig {
  hostname: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

export function dbConfig(env: NodeJS.ProcessEnv = process.env): DbConfig {
  return {
    hostname: env.PGHOST ?? '127.0.0.1',
    port: Number(env.PGPORT ?? 55432),
    username: env.PGUSER ?? 'champs',
    password: env.PGPASSWORD ?? 'champs_dev_pw',
    database: env.PGDATABASE ?? 'champs',
  };
}

let shared: SQL | null = null;

export function db(): SQL {
  if (!shared) shared = new SQL({ ...dbConfig(), max: 4 });
  return shared;
}

export async function closeDb(): Promise<void> {
  if (shared) {
    await shared.close();
    shared = null;
  }
}
