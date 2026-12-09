// Step 3 service layer — จัดการทีม: create / save / duplicate / import / export
// ไม่มี UI: ทุกฟังก์ชันคืนข้อมูล typed ให้ UI หรือ CLI เรียกต่อ
//
// กฎสำคัญ: "บันทึกเป็นทีมแข่ง" (asCompetition) ต้องเรียก validate_team() ก่อน
//   - มี finding ระดับ CRITICAL → ปฏิเสธ (TeamServiceError 'TEAM_NOT_READY')
//   - ยังไม่ครบ 6 ช่อง → ปฏิเสธ (ทีมร่างบันทึกได้ แต่เป็นทีมแข่งไม่ได้)

import { db } from '../db';
import type { Queryable } from '../validation/team';
import { validateTeam, type Finding } from '../validation/team';

export const TEAM_EXPORT_SCHEMA_VERSION = 1;

export class TeamServiceError extends Error {
  code: string;
  details?: unknown;

  constructor(code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'TeamServiceError';
    this.code = code;
    this.details = details;
  }
}

export interface StatPoints {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface SlotInput {
  slot?: number;
  formId: string;
  abilityId?: string | null;
  itemId?: string | null;
  statAlignmentId?: string | null;
  megaFormId?: string | null;
  sp?: Partial<StatPoints>;
  moves?: string[];
}

export interface TeamInput {
  name: string;
  formatId?: string | null;
  regulationId?: string | null;
  notes?: string | null;
  slots?: SlotInput[];
}

export interface SlotRecord extends Required<Omit<SlotInput, 'slot' | 'sp' | 'moves'>> {
  slot: number;
  sp: StatPoints;
  moves: string[];
}

export interface TeamRecord {
  id: string;
  name: string;
  formatId: string | null;
  regulationId: string | null;
  notes: string | null;
  isCompetition: boolean;
  createdAt: string;
  updatedAt: string;
  slots: SlotRecord[];
}

export interface TeamExport {
  schemaVersion: number;
  name: string;
  formatId: string | null;
  regulationId: string | null;
  slots: SlotInput[];
}

export interface CompetitionReport {
  teamId: string;
  ok: boolean;
  findings: Finding[];
  slots: number;
}

// ------------------------------------------------------------------ helpers

const SP_KEYS: (keyof StatPoints)[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

function toSp(input: Partial<StatPoints> = {}): StatPoints {
  const sp = {} as StatPoints;
  for (const k of SP_KEYS) sp[k] = Number(input[k] ?? 0);
  return sp;
}

function asClient(tx: unknown): Queryable {
  return tx as Queryable;
}

async function pgErrorCode(err: unknown): Promise<string | undefined> {
  return (err as { code?: string })?.code;
}

async function withDbErrors<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof TeamServiceError) throw err;
    const code = await pgErrorCode(err);
    throw new TeamServiceError(
      'DB_REJECTED',
      err instanceof Error ? err.message : String(err),
      { pgCode: code },
    );
  }
}

async function insertSlots(client: Queryable, teamId: string, slots: SlotInput[]): Promise<void> {
  if (slots.length > 6) {
    throw new TeamServiceError('TOO_MANY_SLOTS', `team can hold at most 6 slots, got ${slots.length}`);
  }

  const used = new Set<number>();

  for (const [index, input] of slots.entries()) {
    const slot = input.slot ?? index + 1;
    if (slot < 1 || slot > 6) {
      throw new TeamServiceError('INVALID_SLOT_NUMBER', `slot must be between 1 and 6, got ${slot}`);
    }
    if (used.has(slot)) {
      throw new TeamServiceError('DUPLICATE_SLOT_NUMBER', `slot ${slot} appears more than once`);
    }
    used.add(slot);

    const moves = input.moves ?? [];
    if (moves.length > 4) {
      throw new TeamServiceError('TOO_MANY_MOVES', `slot ${slot}: at most 4 moves allowed, got ${moves.length}`);
    }

    const [form] = await client`
      select species_dex_number from pokemon_form where id = ${input.formId}`;
    if (!form) {
      throw new TeamServiceError('UNKNOWN_FORM', `unknown pokemon_form "${input.formId}"`, { slot });
    }

    const sp = toSp(input.sp);

    await client`
      insert into team_slot (
        team_id, slot, form_id, species_dex_number, ability_id, item_id,
        stat_alignment_id, sp_hp, sp_atk, sp_def, sp_spa, sp_spd, sp_spe, mega_form_id
      ) values (
        ${teamId}::uuid, ${slot}, ${input.formId}, ${form.species_dex_number},
        ${input.abilityId ?? null}, ${input.itemId ?? null}, ${input.statAlignmentId ?? null},
        ${sp.hp}, ${sp.atk}, ${sp.def}, ${sp.spa}, ${sp.spd}, ${sp.spe},
        ${input.megaFormId ?? null}
      )`;

    for (const [i, moveId] of moves.entries()) {
      await client`
        insert into team_slot_move (team_id, slot, move_slot, move_id)
        values (${teamId}::uuid, ${slot}, ${i + 1}, ${moveId})`;
    }
  }
}

// ตรวจก่อนบันทึกเป็นทีมแข่ง: ต้องครบ 6 ช่อง และไม่มี CRITICAL
async function assertCompetitionReady(client: Queryable, teamId: string): Promise<CompetitionReport> {
  const [row] = await client`
    select count(*)::int as slots from team_slot where team_id = ${teamId}::uuid`;
  const slots = Number(row?.slots ?? 0);
  const result = await validateTeam(teamId, { client, lang: 'en' });
  const ok = slots === 6 && result.summary.critical === 0;

  if (!ok) {
    throw new TeamServiceError(
      'TEAM_NOT_READY',
      `team cannot be saved as a competition team (slots=${slots}, critical=${result.summary.critical})`,
      { slots, findings: result.findings, warnings: result.summary.warn },
    );
  }

  return { teamId, ok, findings: result.findings, slots };
}

async function touchTeam(client: Queryable, teamId: string, isCompetition: boolean): Promise<void> {
  await client`
    update team
       set is_competition = ${isCompetition},
           updated_at = now()
     where id = ${teamId}::uuid`;
}

// ------------------------------------------------------------------ read

export async function getTeam(teamId: string, client?: Queryable): Promise<TeamRecord> {
  const c = client ?? (db() as unknown as Queryable);
  const [row] = await c`
    select id, name, format_id, regulation_id, notes, is_competition,
           created_at, updated_at
      from team where id = ${teamId}::uuid`;
  if (!row) throw new TeamServiceError('TEAM_NOT_FOUND', `team ${teamId} not found`);

  const slotRows = await c`
    select s.slot, s.form_id, s.ability_id, s.item_id, s.stat_alignment_id, s.mega_form_id,
           s.sp_hp, s.sp_atk, s.sp_def, s.sp_spa, s.sp_spd, s.sp_spe,
           coalesce((
             select array_agg(m.move_id order by m.move_slot)
               from team_slot_move m
              where m.team_id = s.team_id and m.slot = s.slot
           ), '{}') as moves
      from team_slot s
     where s.team_id = ${teamId}::uuid
     order by s.slot`;

  return {
    id: row.id,
    name: row.name,
    formatId: row.format_id,
    regulationId: row.regulation_id,
    notes: row.notes,
    isCompetition: Boolean(row.is_competition),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    slots: slotRows.map((s) => ({
      slot: s.slot,
      formId: s.form_id,
      abilityId: s.ability_id,
      itemId: s.item_id,
      statAlignmentId: s.stat_alignment_id,
      megaFormId: s.mega_form_id,
      sp: {
        hp: s.sp_hp,
        atk: s.sp_atk,
        def: s.sp_def,
        spa: s.sp_spa,
        spd: s.sp_spd,
        spe: s.sp_spe,
      },
      moves: s.moves ?? [],
    })),
  };
}

// ------------------------------------------------------------------ write

export interface CreateOptions {
  asCompetition?: boolean;
}

export async function createTeam(
  input: TeamInput,
  opts: CreateOptions = {},
): Promise<TeamRecord> {
  const teamId = await withDbErrors(() =>
    db().begin(async (tx0) => {
      const tx = asClient(tx0);
      const [row] = await tx`
        insert into team (name, format_id, regulation_id, notes)
        values (${input.name}, ${input.formatId ?? null}, ${input.regulationId ?? null},
                ${input.notes ?? null})
        returning id`;
      const id = row.id as string;
      await insertSlots(tx, id, input.slots ?? []);
      if (opts.asCompetition) {
        await assertCompetitionReady(tx, id);
        await touchTeam(tx, id, true);
      }
      return id;
    }),
  );

  return getTeam(teamId);
}

// แทนที่ slot ทั้งหมดแบบ atomic; is_competition จะถูกตั้งใหม่ตาม asCompetition
export async function saveTeam(
  teamId: string,
  input: TeamInput,
  opts: CreateOptions = {},
): Promise<TeamRecord> {
  await withDbErrors(() =>
    db().begin(async (tx0) => {
      const tx = asClient(tx0);
      const [existing] = await tx`select id from team where id = ${teamId}::uuid`;
      if (!existing) throw new TeamServiceError('TEAM_NOT_FOUND', `team ${teamId} not found`);

      await tx`
        update team
           set name = ${input.name},
               format_id = ${input.formatId ?? null},
               regulation_id = ${input.regulationId ?? null},
               notes = ${input.notes ?? null},
               is_competition = false
         where id = ${teamId}::uuid`;

      // team_slot_move มี on delete cascade ผ่าน team_slot
      await tx`delete from team_slot where team_id = ${teamId}::uuid`;
      await insertSlots(tx, teamId, input.slots ?? []);

      if (opts.asCompetition) await assertCompetitionReady(tx, teamId);
      await touchTeam(tx, teamId, Boolean(opts.asCompetition));
    }),
  );

  return getTeam(teamId);
}

// ตรวจทีมแล้วตัดสินว่าบันทึกเป็นทีมแข่งได้หรือไม่ (ไม่แก้ข้อมูล)
export async function checkCompetitionReady(teamId: string): Promise<CompetitionReport> {
  const client = db() as unknown as Queryable;
  const [row] = await client`
    select count(*)::int as slots from team_slot where team_id = ${teamId}::uuid`;
  const result = await validateTeam(teamId, { client, lang: 'en' });
  return {
    teamId,
    ok: Number(row?.slots ?? 0) === 6 && result.summary.critical === 0,
    findings: result.findings,
    slots: Number(row?.slots ?? 0),
  };
}

// สำเนาเป็นทีมร่าง (is_competition = false) — ผู้ใช้ต้องตรวจ/ยืนยันเองก่อนส่งแข่ง
export async function duplicateTeam(teamId: string, newName?: string): Promise<TeamRecord> {
  const source = await getTeam(teamId);
  return createTeam({
    name: newName ?? `${source.name} (copy)`,
    formatId: source.formatId,
    regulationId: source.regulationId,
    notes: source.notes,
    slots: source.slots.map((s) => ({
      slot: s.slot,
      formId: s.formId,
      abilityId: s.abilityId,
      itemId: s.itemId,
      statAlignmentId: s.statAlignmentId,
      megaFormId: s.megaFormId,
      sp: s.sp,
      moves: s.moves,
    })),
  });
}

// ------------------------------------------------------------------ import / export

export async function exportTeam(teamId: string): Promise<TeamExport> {
  const team = await getTeam(teamId);
  return {
    schemaVersion: TEAM_EXPORT_SCHEMA_VERSION,
    name: team.name,
    formatId: team.formatId,
    regulationId: team.regulationId,
    slots: team.slots.map((s) => ({
      slot: s.slot,
      formId: s.formId,
      abilityId: s.abilityId,
      itemId: s.itemId,
      statAlignmentId: s.statAlignmentId,
      megaFormId: s.megaFormId,
      sp: s.sp,
      moves: s.moves,
    })),
  };
}

export function exportTeamToJson(team: TeamExport): string {
  return JSON.stringify(team, null, 2);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// ตรวจรูปร่างของ payload ก่อนแตะ DB — ไม่รับค่าที่ไม่รู้จักแบบเงียบ ๆ
export function parseTeamExport(raw: unknown): TeamExport {
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!isObject(data)) throw new TeamServiceError('INVALID_EXPORT', 'export payload must be an object');

  if (data.schemaVersion !== TEAM_EXPORT_SCHEMA_VERSION) {
    throw new TeamServiceError(
      'INVALID_EXPORT',
      `unsupported schemaVersion: ${String(data.schemaVersion)} (expected ${TEAM_EXPORT_SCHEMA_VERSION})`,
    );
  }
  if (typeof data.name !== 'string' || data.name.trim() === '') {
    throw new TeamServiceError('INVALID_EXPORT', 'name is required');
  }
  if (!Array.isArray(data.slots)) {
    throw new TeamServiceError('INVALID_EXPORT', 'slots must be an array');
  }

  const slots: SlotInput[] = data.slots.map((s, i) => {
    if (!isObject(s)) throw new TeamServiceError('INVALID_EXPORT', `slots[${i}] must be an object`);
    if (typeof s.formId !== 'string') {
      throw new TeamServiceError('INVALID_EXPORT', `slots[${i}].formId is required`);
    }
    const moves = s.moves ?? [];
    if (!Array.isArray(moves) || moves.some((m) => typeof m !== 'string')) {
      throw new TeamServiceError('INVALID_EXPORT', `slots[${i}].moves must be a string array`);
    }
    return {
      slot: typeof s.slot === 'number' ? s.slot : i + 1,
      formId: s.formId,
      abilityId: (s.abilityId as string | null) ?? null,
      itemId: (s.itemId as string | null) ?? null,
      statAlignmentId: (s.statAlignmentId as string | null) ?? null,
      megaFormId: (s.megaFormId as string | null) ?? null,
      sp: isObject(s.sp) ? (s.sp as Partial<StatPoints>) : {},
      moves: moves as string[],
    };
  });

  return {
    schemaVersion: TEAM_EXPORT_SCHEMA_VERSION,
    name: data.name,
    formatId: (data.formatId as string | null) ?? null,
    regulationId: (data.regulationId as string | null) ?? null,
    slots,
  };
}

export interface ImportOptions {
  name?: string;
  asCompetition?: boolean;
}

export async function importTeam(raw: unknown, opts: ImportOptions = {}): Promise<TeamRecord> {
  const parsed = parseTeamExport(raw);
  return createTeam(
    {
      name: opts.name ?? parsed.name,
      formatId: parsed.formatId,
      regulationId: parsed.regulationId,
      slots: parsed.slots,
    },
    { asCompetition: opts.asCompetition },
  );
}
