import { db } from '../db';
import type { Queryable } from '../validation/team';
import { analyze } from './index';

// Bun.sql client: callable tagged-template + array helper for ANY()
interface SqlClient {
  (strings: TemplateStringsArray, ...values: unknown[]): Promise<any[]>;
  array(values: unknown[], type: string): unknown;
}
import type { Team, Member, Move, Stats, AnalysisResult } from './types';

function toStats(row: Record<string, unknown>, sp: Record<string, number>): Stats {
  return {
    hp: Number(row.base_hp ?? 0) + (sp.hp ?? 0),
    atk: Number(row.base_atk ?? 0) + (sp.atk ?? 0),
    def: Number(row.base_def ?? 0) + (sp.def ?? 0),
    spa: Number(row.base_spa ?? 0) + (sp.spa ?? 0),
    spd: Number(row.base_spd ?? 0) + (sp.spd ?? 0),
    spe: Number(row.base_spe ?? 0) + (sp.spe ?? 0),
  };
}

export async function analyzeTeamById(
  teamId: string,
  client?: Queryable,
): Promise<AnalysisResult> {
  const c: SqlClient = (client ?? db()) as SqlClient;

  // 1. team header
  const [teamRow] = await c`
    select id, format_id, regulation_id from team where id = ${teamId}::uuid`;
  if (!teamRow) {
    throw new Error(`team ${teamId} not found`);
  }

  const fid = String(teamRow.format_id ?? '').toLowerCase();
  const format: 'single' | 'double' =
    fid.includes('double') || fid === 'vgc' ? 'double' : 'single';

  // 2. slots
  const slotRows = await c`
    select s.slot, s.form_id, s.ability_id, s.item_id,
           s.sp_hp, s.sp_atk, s.sp_def, s.sp_spa, s.sp_spd, s.sp_spe,
           pf.name_en as form_name, pf.type1, pf.type2,
           pf.base_hp, pf.base_atk, pf.base_def, pf.base_spa, pf.base_spd, pf.base_spe,
           coalesce((
             select array_agg(m.move_id order by m.move_slot)
               from team_slot_move m
              where m.team_id = s.team_id and m.slot = s.slot
           ), '{}') as moves,
           (pf.id is null) as form_missing
      from team_slot s
      left join pokemon_form pf on pf.id = s.form_id
     where s.team_id = ${teamId}::uuid
     order by s.slot`;

  // Check for missing forms
  const missingForms = slotRows.filter((s: any) => s.form_missing);
  if (missingForms.length > 0) {
    const ids = missingForms.map((s: any) => s.form_id).join(', ');
    throw new Error(`missing pokemon_form for: ${ids}`);
  }

  // 3. fetch move details for all move ids used
  const moveIds = new Set<string>();
  for (const s of slotRows) {
    for (const m of (s.moves ?? [])) moveIds.add(m);
  }
  const moveMap = new Map<string, { name: string; type: string; category: string }>();
  if (moveIds.size > 0) {
    const ids = [...moveIds];
    const rows = await c`select id, name_en, type_id, category from move where id = any(${c.array(ids, 'text')})`;
    for (const r of rows) {
      moveMap.set(r.id, {
        name: r.name_en,
        type: r.type_id ?? 'normal',
        category: r.category ?? 'STATUS',
      });
    }
  }

  // 4. build members
  const members: Member[] = slotRows.map((s) => {
    const sp: Record<string, number> = {
      hp: s.sp_hp ?? 0, atk: s.sp_atk ?? 0, def: s.sp_def ?? 0,
      spa: s.sp_spa ?? 0, spd: s.sp_spd ?? 0, spe: s.sp_spe ?? 0,
    };
    const types = [s.type1, s.type2].filter(Boolean) as string[];
    const moves: Move[] = (s.moves ?? []).map((mid: string) => {
      const info = moveMap.get(mid);
      return {
        name: info?.name ?? mid,
        type: info?.type ?? 'normal',
        category: (info?.category ?? 'STATUS') as Move['category'],
      };
    });
    return {
      name: s.form_name,
      types,
      stats: toStats(s, sp),
      ability: s.ability_id ?? 'none',
      item: s.item_id ?? null,
      nature: 'neutral',
      moves,
    };
  });

  const team: Team = {
    members,
    format,
    regulation: teamRow.regulation_id ?? 'M-D',
  };

  return analyze(team);
}
