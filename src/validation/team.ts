// Service layer ของ Step 3: ตรวจทีม + ผูกป้ายข้อมูลที่ยังไม่ยืนยัน
// กฎระดับ DB (learnset) บังคับด้วย trigger แล้ว — ที่นี่เรียก validate_team() ใน DB
// เพื่อให้กฎอยู่ที่เดียว ไม่กระจายไปในแอป

import { db } from '../db';
import { message, severityOf, type Lang, type Severity } from './messages';

export interface Queryable {
  (strings: TemplateStringsArray, ...values: unknown[]): Promise<any[]>;
}

export interface Finding {
  severity: Severity;
  code: string;
  subjectKind: string;
  subjectId: string | null;
  field: string | null;
  detail: Record<string, unknown>;
  message: string;
}

export interface Badge {
  scope: string;
  slot: number | null;
  moveSlot: number | null;
  entityKind: string;
  entityId: string;
  field: string;
  status: string;
  detail: string | null;
}

export interface TeamValidationResult {
  teamId: string;
  ok: boolean;
  findings: Finding[];
  badges: Badge[];
  summary: { critical: number; warn: number; info: number };
}

export interface ValidateOptions {
  lang?: Lang;
  client?: Queryable;
}

export async function validateTeam(
  teamId: string,
  opts: ValidateOptions = {},
): Promise<TeamValidationResult> {
  const lang: Lang = opts.lang ?? 'th';
  const client: Queryable = opts.client ?? (db() as unknown as Queryable);

  const rows = await client`
    select severity, code, subject_kind, subject_id, field, detail
      from validate_team(${teamId}::uuid)
  `;

  const findings: Finding[] = rows.map((r) => ({
    severity: (r.severity ?? severityOf(r.code)) as Severity,
    code: r.code,
    subjectKind: r.subject_kind,
    subjectId: r.subject_id,
    field: r.field,
    detail: (r.detail ?? {}) as Record<string, unknown>,
    message: message(r.code, lang),
  }));

  const summary = {
    critical: findings.filter((f) => f.severity === 'CRITICAL').length,
    warn: findings.filter((f) => f.severity === 'WARN').length,
    info: findings.filter((f) => f.severity === 'INFO').length,
  };

  return {
    teamId,
    ok: summary.critical === 0,
    findings,
    badges: await teamBadges(teamId, opts.client),
    summary,
  };
}

// ป้ายจาก sync_issue ของ entity ที่ทีมนี้ใช้จริง (ไม่รวม issue ของ entity ที่ทีมไม่ได้อ้างถึง)
export async function teamBadges(teamId: string, client?: Queryable): Promise<Badge[]> {
  const c: Queryable = client ?? (db() as unknown as Queryable);
  const rows = await c`
    select scope, slot, move_slot, entity_kind, entity_id, field, status, detail
      from team_sync_badges(${teamId}::uuid)
  `;

  return rows.map((r) => ({
    scope: r.scope,
    slot: r.slot === null ? null : Number(r.slot),
    moveSlot: r.move_slot === null ? null : Number(r.move_slot),
    entityKind: r.entity_kind,
    entityId: r.entity_id,
    field: r.field,
    status: r.status,
    detail: r.detail ?? null,
  }));
}

export async function isTeamOk(teamId: string, client?: Queryable): Promise<boolean> {
  const c: Queryable = client ?? (db() as unknown as Queryable);
  const [row] = await c`select is_team_ok(${teamId}::uuid) as ok`;
  return Boolean(row?.ok);
}
