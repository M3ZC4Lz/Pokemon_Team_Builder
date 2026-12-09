// ทดสอบ service layer Step 3 กับ Postgres จริง โดยไม่ทิ้งข้อมูล
// ทุกอย่างอยู่ใน transaction เดียว แล้ว rollback ตอนจบ
// ใช้: bun scripts/test-team-validation.ts

import { closeDb, db } from '../src/db';
import { isTeamOk, validateTeam } from '../src/validation/team';

class Rollback extends Error {}

const sql = db();
let failures = 0;

function check(name: string, cond: boolean, extra?: unknown) {
  if (cond) {
    console.log(`ok   ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra)}`}`);
  }
}

function codes(res: Awaited<ReturnType<typeof validateTeam>>): string[] {
  return res.findings.map((f) => f.code);
}

try {
  await sql.begin(async (tx) => {
    const q = tx as any;

    // ------------------------------------------------------------ fixtures
    const [pair] = await q`
      select l.form_id, l.move_id, pf.species_dex_number
        from form_learnset l
        join pokemon_form pf on pf.id = l.form_id
       order by l.form_id, l.move_id
       limit 1`;
    const [ab] = await q`select ability_id from form_ability where form_id = ${pair.form_id} limit 1`;
    const abilityId = ab?.ability_id ?? null;

    async function newTeam(regulation: string | null, format: string | null): Promise<string> {
      const [t] = await q`
        insert into team (name, regulation_id, format_id)
        values ('validation test', ${regulation}, ${format})
        returning id`;
      await q`
        insert into team_slot (team_id, slot, form_id, species_dex_number, ability_id)
        values (${t.id}, 1, ${pair.form_id}, ${pair.species_dex_number}, ${abilityId})`;
      await q`
        insert into team_slot_move (team_id, slot, move_slot, move_id)
        values (${t.id}, 1, 1, ${pair.move_id})`;
      return t.id;
    }

    async function withSavepoint(fn: () => Promise<void>) {
      await q.unsafe('savepoint sp_test');
      try {
        await fn();
      } finally {
        await q.unsafe('rollback to savepoint sp_test');
      }
    }

    // ------------------------------------------------------------ A: ทีมปกติ M-D
    const teamA = await newTeam('M-D', 'DOUBLE');
    const a = await validateTeam(teamA, { client: q, lang: 'en' });
    check('A: no CRITICAL for legal M-D team', a.ok, codes(a));
    check('A: TEAM_SIZE_DRAFT (1 slot)', codes(a).includes('TEAM_SIZE_DRAFT'), codes(a));
    check('A: M-D has item snapshot (no ITEM_SNAPSHOT_MISSING)', !codes(a).includes('ITEM_SNAPSHOT_MISSING'), codes(a));
    check(
      'A: badges link regulation_move / regulation_ability / training_cost',
      ['regulation_move', 'regulation_ability', 'training_cost', 'pokemon_form'].every((k) =>
        a.badges.some((b) => b.entityKind === k),
      ),
      a.badges.map((b) => b.entityKind),
    );
    check('A: badge status is PROPOSED/NEEDS_VERIFICATION', a.badges.every((b) => b.status !== 'VERIFIED'));
    check('A: message localized to en', a.findings.every((f) => !/[ก-๙]/.test(f.message)));
    check('A: is_team_ok = true', (await isTeamOk(teamA, q)) === true);

    // ------------------------------------------------------------ A2: ป้ายของ move / move_version_data
    const [mvRow] = await q`
      select l.form_id, l.move_id, pf.species_dex_number
        from form_learnset l
        join pokemon_form pf on pf.id = l.form_id
       where exists (select 1 from sync_issue i
                      where i.entity_kind = 'move' and i.entity_id = l.move_id)
         and exists (select 1 from sync_issue i
                      where i.entity_kind = 'move_version_data'
                        and i.entity_id = l.move_id || '@1.3.0')
       order by l.form_id, l.move_id
       limit 1`;
    check('A2: fixture move with PROPOSED move + move_version_data issues', Boolean(mvRow), mvRow);

    if (mvRow) {
      const [teamMv] = await q`
        insert into team (name, regulation_id, format_id)
        values ('badge move test', 'M-D', 'DOUBLE')
        returning id`;
      await q`
        insert into team_slot (team_id, slot, form_id, species_dex_number)
        values (${teamMv.id}, 1, ${mvRow.form_id}, ${mvRow.species_dex_number})`;
      await q`
        insert into team_slot_move (team_id, slot, move_slot, move_id)
        values (${teamMv.id}, 1, 1, ${mvRow.move_id})`;

      const r = await validateTeam(teamMv.id, { client: q, lang: 'en' });
      const moveBadges = r.badges.filter((b) => b.entityKind === 'move');
      const mvdBadges = r.badges.filter((b) => b.entityKind === 'move_version_data');

      check(
        'A2: move badge only for the move this team uses',
        moveBadges.length > 0 && moveBadges.every((b) => b.entityId === mvRow.move_id),
        moveBadges,
      );
      check(
        'A2: move badge has scope/slot/moveSlot',
        moveBadges.some((b) => b.scope === 'move' && b.slot === 1 && b.moveSlot === 1),
        moveBadges,
      );
      check(
        'A2: move_version_data badge for <move>@1.3.0',
        mvdBadges.length > 0 && mvdBadges.every((b) => b.entityId === `${mvRow.move_id}@1.3.0`),
        mvdBadges,
      );
      check(
        'A2: regulation_move badge for M-D/<move>',
        r.badges.some((b) => b.entityKind === 'regulation_move' && b.entityId === `M-D/${mvRow.move_id}`),
        r.badges.map((b) => `${b.entityKind}:${b.entityId}`),
      );

      const [unused] = await q`select id from move where id <> ${mvRow.move_id} limit 1`;
      check(
        'A2: no badge for a move the team does not use',
        !r.badges.some((b) => b.entityKind === 'move' && b.entityId === unused.id),
        r.badges.map((b) => `${b.entityKind}:${b.entityId}`),
      );
    }

    // ------------------------------------------------------------ B: mega ผิด
    // ต้องใช้ฟอร์มที่ regulation ไม่ได้เปิด mega_allowed — ปกติ Venusaur มี Mega จึงไม่ควร error
    const [noMegaBase] = await q`
      select rf.form_id, pf.species_dex_number from regulation_form rf
        join pokemon_form pf on pf.id = rf.form_id
       where rf.regulation_id = 'M-D' and not rf.mega_allowed and not pf.is_mega
       limit 1`;
    const [noMegaMove] = await q`
      select move_id from form_learnset where form_id = ${noMegaBase.form_id} limit 1`;
    const [teamB] = await q`
      insert into team (name, regulation_id, format_id)
      values ('mega test', 'M-D', 'DOUBLE') returning id`;
    await q`
      insert into team_slot (team_id, slot, form_id, species_dex_number)
      values (${teamB.id}, 1, ${noMegaBase.form_id}, ${noMegaBase.species_dex_number})`;
    await q`
      insert into team_slot_move (team_id, slot, move_slot, move_id)
      values (${teamB.id}, 1, 1, ${noMegaMove.move_id})`;

    const megaForm = (
      await q`select id from pokemon_form where is_mega and id <> ${noMegaBase.form_id} limit 1`
    )[0];
    await q`update team_slot set mega_form_id = ${megaForm.id} where team_id = ${teamB.id} and slot = 1`;
    const b = await validateTeam(teamB.id, { client: q, lang: 'en' });
    check('B: MEGA_NOT_ALLOWED', codes(b).includes('MEGA_NOT_ALLOWED'), codes(b));
    check('B: MEGA_BASE_MISMATCH', codes(b).includes('MEGA_BASE_MISMATCH'), codes(b));
    check('B: is_team_ok = false', (await isTeamOk(teamB.id, q)) === false);
    await q`update team_slot set mega_form_id = null where team_id = ${teamB.id} and slot = 1`;

    // ------------------------------------------------------------ C: regulation ไม่มี roster snapshot (M-C)
    const teamC = await newTeam('M-C', 'DOUBLE');
    const c = await validateTeam(teamC, { client: q, lang: 'en' });
    check('C: REGULATION_SNAPSHOT_MISSING for M-C', codes(c).includes('REGULATION_SNAPSHOT_MISSING'), codes(c));
    check('C: no MOVE_NOT_LEGAL when no move snapshot', !codes(c).includes('MOVE_NOT_LEGAL_IN_REGULATION'), codes(c));

    // ------------------------------------------------------------ D: move ไม่อยู่ regulation_move
    await withSavepoint(async () => {
      await q`delete from regulation_move where regulation_id = 'M-D' and move_id = ${pair.move_id}`;
      const d = await validateTeam(teamA, { client: q, lang: 'en' });
      check('D: MOVE_NOT_LEGAL_IN_REGULATION', codes(d).includes('MOVE_NOT_LEGAL_IN_REGULATION'), codes(d));
    });

    // ------------------------------------------------------------ E: move ใช้ไม่ได้
    await withSavepoint(async () => {
      await q`update move_availability set is_usable = false where move_id = ${pair.move_id}`;
      const e = await validateTeam(teamA, { client: q, lang: 'en' });
      check('E: MOVE_UNAVAILABLE', codes(e).includes('MOVE_UNAVAILABLE'), codes(e));
    });

    // ------------------------------------------------------------ F: ability ไม่ใช่ของฟอร์ม
    await withSavepoint(async () => {
      const [wrong] = await q`
        select a.id from ability a
         where not exists (
           select 1 from form_ability fa
            where fa.form_id = ${pair.form_id} and fa.ability_id = a.id
         )
         limit 1`;
      await q`update team_slot set ability_id = ${wrong.id} where team_id = ${teamA} and slot = 1`;
      const f = await validateTeam(teamA, { client: q, lang: 'en' });
      check('F: ABILITY_NOT_ON_FORM', codes(f).includes('ABILITY_NOT_ON_FORM'), codes(f));
    });

    // ------------------------------------------------------------ G: item ไม่ legal ใน regulation
    await withSavepoint(async () => {
      await q`insert into item (id, name_en, category) values ('test-item', 'Test Item', 'test')`;
      await q`insert into regulation_item (regulation_id, item_id, is_legal) values ('M-D', 'test-item', false)`;
      await q`update team_slot set item_id = 'test-item' where team_id = ${teamA} and slot = 1`;
      const g = await validateTeam(teamA, { client: q, lang: 'en' });
      check('G: ITEM_NOT_LEGAL_IN_REGULATION', codes(g).includes('ITEM_NOT_LEGAL_IN_REGULATION'), codes(g));
    });

    // ------------------------------------------------------------ H: ฟอร์มถูกห้าม
    await withSavepoint(async () => {
      await q`update regulation_form set is_eligible = false where regulation_id = 'M-D' and form_id = ${pair.form_id}`;
      const h = await validateTeam(teamA, { client: q, lang: 'en' });
      check('H: FORM_NOT_ELIGIBLE', codes(h).includes('FORM_NOT_ELIGIBLE'), codes(h));
    });

    // ------------------------------------------------------------ I: ยังไม่เลือก regulation/format
    const [teamI] = await q`insert into team (name) values ('no regulation') returning id`;
    const i = await validateTeam(teamI.id, { client: q, lang: 'th' });
    check('I: REGULATION_UNSET', codes(i).includes('REGULATION_UNSET'), codes(i));
    check('I: FORMAT_UNSET', codes(i).includes('FORMAT_UNSET'), codes(i));
    check('I: message localized to th', i.findings.some((f) => /[ก-๙]/.test(f.message)));

    // ------------------------------------------------------------ J: ทีมที่ไม่มี
    const j = await validateTeam('00000000-0000-4000-8000-000000000000', { client: q, lang: 'en' });
    check('J: TEAM_NOT_FOUND', codes(j).includes('TEAM_NOT_FOUND'), codes(j));

    throw new Rollback();
  });
} catch (err) {
  if (!(err instanceof Rollback)) throw err;
}

await closeDb();

if (failures > 0) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log('all validation checks passed');
