// Shared DB helpers for Step 6 advisors.

import type { Queryable } from '../validation/team';
import type { PokemonCandidate } from './types';

export function clientOf(c?: Queryable): Queryable | null {
  return c ?? null;
}

export async function eligibleForms(
  client: Queryable,
  regulationId: string | null,
): Promise<PokemonCandidate[]> {
  try {
    const rows = regulationId
      ? await client`
          select pf.id, pf.name_en, pf.type1, pf.type2,
                 pf.base_hp, pf.base_atk, pf.base_def, pf.base_spa, pf.base_spd, pf.base_spe,
                 rf.mega_allowed
            from pokemon_form pf
            join regulation_form rf on rf.form_id = pf.id
           where rf.regulation_id = ${regulationId}
             and rf.is_eligible = true
           order by pf.name_en`
      : await client`
          select id, name_en, type1, type2,
                 base_hp, base_atk, base_def, base_spa, base_spd, base_spe,
                 false as mega_allowed
            from pokemon_form
           order by name_en`;
    const out: PokemonCandidate[] = [];
    for (const r of rows as any[]) {
      const ab = await client`
        select ability_id from form_ability where form_id = ${r.id} order by slot`;
      out.push({
        formId: r.id,
        name: r.name_en,
        types: [r.type1, r.type2].filter(Boolean),
        baseStats: {
          hp: r.base_hp ?? 0,
          atk: r.base_atk ?? 0,
          def: r.base_def ?? 0,
          spa: r.base_spa ?? 0,
          spd: r.base_spd ?? 0,
          spe: r.base_spe ?? 0,
        },
        abilities: (ab as any[]).map((a) => a.ability_id),
        megaAllowed: Boolean(r.mega_allowed),
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function formByName(client: Queryable, name: string): Promise<PokemonCandidate | null> {
  try {
    const rows = await client`
      select id, name_en, type1, type2,
             base_hp, base_atk, base_def, base_spa, base_spd, base_spe
        from pokemon_form
       where lower(name_en) = lower(${name})
       limit 1` as any[];
    if (!rows.length) return null;
    const r = rows[0];
    const ab = await client`
      select ability_id from form_ability where form_id = ${r.id} order by slot`;
    return {
      formId: r.id,
      name: r.name_en,
      types: [r.type1, r.type2].filter(Boolean),
      baseStats: {
        hp: r.base_hp ?? 0, atk: r.base_atk ?? 0, def: r.base_def ?? 0,
        spa: r.base_spa ?? 0, spd: r.base_spd ?? 0, spe: r.base_spe ?? 0,
      },
      abilities: (ab as any[]).map((a) => a.ability_id),
      megaAllowed: false,
    };
  } catch {
    return null;
  }
}

export async function learnsetMoves(
  client: Queryable,
  formId: string,
): Promise<{ moveId: string; name: string; type: string; category: string; power: number | null }[]> {
  try {
    const rows = await client`
      select m.id, m.name_en, m.type_id, m.category,
             mvd.power
        from form_learnset fl
        join move m on m.id = fl.move_id
        left join move_version_data mvd
          on mvd.move_id = m.id
         and mvd.game_version_id = (select id from game_version where is_current limit 1)
       where fl.form_id = ${formId}
       order by m.name_en` as any[];
    return rows.map((r) => ({
      moveId: r.id,
      name: r.name_en,
      type: r.type_id,
      category: r.category,
      power: r.power === null || r.power === undefined ? null : Number(r.power),
    }));
  } catch {
    return [];
  }
}

export async function eligibleItems(
  client: Queryable,
  regulationId: string | null,
): Promise<{ id: string; name: string; category: string | null; effect: string | null }[]> {
  try {
    const rows = regulationId
      ? await client`
          select i.id, i.name_en as name, i.category, i.effect
            from item i
            join regulation_item ri on ri.item_id = i.id
           where ri.regulation_id = ${regulationId}
             and ri.is_legal = true
           order by i.name_en`
      : await client`select id, name_en as name, category, effect from item order by name_en`;
    return (rows as any[]).map((r) => ({ id: r.id, name: r.name, category: r.category, effect: r.effect ?? null }));
  } catch {
    return [];
  }
}

export async function abilityInfo(
  client: Queryable,
  abilityId: string,
): Promise<{ id: string; name: string; effect: string | null } | null> {
  try {
    const rows = await client`
      select a.id, a.name_en as name, avd.effect
        from ability a
        left join ability_version_data avd on avd.ability_id = a.id
       where a.id = ${abilityId}
       limit 1` as any[];
    if (!rows.length) return null;
    return { id: rows[0].id, name: rows[0].name, effect: rows[0].effect ?? null };
  } catch {
    return null;
  }
}