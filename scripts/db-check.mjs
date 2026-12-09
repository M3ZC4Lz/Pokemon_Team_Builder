// ตรวจ SQL โดยไม่ต้องมี Docker: รัน migration + seed บน PGlite (Postgres WASM)
// ใช้: bun scripts/db-check.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const root = fileURLToPath(new URL('..', import.meta.url));
const db = new PGlite();

const runDir = async (dir) => {
  const files = readdirSync(join(root, dir)).filter((f) => f.endsWith('.sql')).sort();
  for (const f of files) {
    const sql = readFileSync(join(root, dir, f), 'utf8');
    try {
      await db.exec(sql);
      console.log(`ok   ${dir}/${f}`);
    } catch (err) {
      console.error(`FAIL ${dir}/${f}\n${err.message}`);
      process.exitCode = 1;
      return false;
    }
  }
  return true;
};

if (!(await runDir('db/migrations'))) process.exit(1);
if (!(await runDir('db/seeds'))) process.exit(1);

const counts = await db.query(`
  select
    (select count(*) from source)              as sources,
    (select count(*) from game_version)        as versions,
    (select count(*) from regulation)          as regulations,
    (select count(*) from season)              as seasons,
    (select count(*) from battle_rule)         as battle_rules,
    (select count(*) from event)               as events,
    (select count(*) from type)                as types,
    (select count(*) from type_effectiveness)   as type_chart,
    (select count(*) from species)             as species,
    (select count(*) from pokemon_form)        as forms,
    (select count(*) from regulation_form)     as eligibility,
    (select count(*) from regulation_move)     as regulation_moves,
    (select count(*) from regulation_ability)  as regulation_abilities,
    (select count(*) from regulation_item)     as regulation_items,
    (select count(*) from form_learnset)       as learnset_rows,
    (select count(*) from field_provenance)    as provenance_rows,
    (select count(*) from field_provenance where status <> 'VERIFIED') as unverified_fields,
    (select count(*) from sync_issue)          as sync_issues,
    (select count(*) from regulation_item where source_id is null) as items_without_source,
    (select count(*) from v_team_slot_move_violation)             as slot_move_violations,
    (select count(*) from training_cost)       as training_costs
`);
console.log('--- counts ---');
console.log(counts.rows[0]);

const roster = await db.query('select * from v_regulation_roster_count order by regulation_id');
console.log('--- roster view ---');
console.table(roster.rows);

const coverage = await db.query('select * from v_regulation_snapshot_coverage order by regulation_id');
console.log('--- regulation snapshot coverage ---');
console.table(coverage.rows);

const issues = await db.query('select * from v_open_issue_summary order by entity_kind, status');
console.log('--- open issue summary ---');
console.table(issues.rows);

// ทุก field ที่ยังไม่ VERIFIED ต้องมี issue เปิดอยู่
const missingIssues = await db.query(`
  select count(*)::int as n
  from field_provenance p
  where p.status <> 'VERIFIED'
    and not exists (
      select 1 from sync_issue s
       where s.entity_kind = p.entity_kind
         and s.entity_id is not distinct from p.entity_id
         and s.field     is not distinct from p.field
    )
`);
if (missingIssues.rows[0].n !== 0) {
  console.error(`FAIL ${missingIssues.rows[0].n} unverified field(s) without a sync_issue row`);
  process.exitCode = 1;
} else {
  console.log('ok   every unverified field has a sync_issue row');
}

// ---------------------------------------------------------------- trigger test
// พิสูจน์ว่า team_slot_move บังคับ learnset จริง: legal ผ่าน / illegal ถูกปฏิเสธ
const legal = (
  await db.query('select form_id, move_id from form_learnset order by form_id, move_id limit 1')
).rows[0];
const sp = (
  await db.query('select species_dex_number from pokemon_form where id = $1', [legal.form_id])
).rows[0];
const teamId = (
  await db.query("insert into team (name) values ('trigger test') returning id")
).rows[0].id;

await db.query(
  'insert into team_slot (team_id, slot, form_id, species_dex_number) values ($1, 1, $2, $3)',
  [teamId, legal.form_id, sp.species_dex_number],
);

let triggerOk = true;
const fail = (msg) => {
  triggerOk = false;
  console.error(`FAIL ${msg}`);
  process.exitCode = 1;
};

const illegalMove = (
  await db.query(
    `select m.id from move m
      where not exists (select 1 from form_learnset l
                         where l.form_id = $1 and l.move_id = m.id)
      limit 1`,
    [legal.form_id],
  )
).rows[0];

// 1) move ที่อยู่ใน learnset ต้อง insert ได้
await db.query('insert into team_slot_move (team_id, slot, move_slot, move_id) values ($1,1,1,$2)', [
  teamId,
  legal.move_id,
]);
console.log(`ok   legal move accepted (${legal.form_id} + ${legal.move_id})`);

// 2) move ที่ไม่อยู่ใน learnset ต้องถูกปฏิเสธ
if (!illegalMove) {
  fail('no move outside learnset found — cannot test rejection');
} else {
  let rejected = false;
  try {
    await db.query('insert into team_slot_move (team_id, slot, move_slot, move_id) values ($1,1,2,$2)', [
      teamId,
      illegalMove.id,
    ]);
  } catch (err) {
    rejected = err.message.includes('form_learnset');
    if (!rejected) fail(`wrong error for illegal move: ${err.message}`);
  }
  if (!rejected) fail(`illegal move ${illegalMove.id} was accepted`);
  else console.log(`ok   illegal move rejected (${illegalMove.id})`);
}

// 3) เปลี่ยนฟอร์มเป็นฟอร์มที่ไม่มี move เดิม ต้องถูกปฏิเสธ
const otherForm = (
  await db.query(
    `select f.id, f.species_dex_number from pokemon_form f
      where not exists (select 1 from form_learnset l
                         where l.form_id = f.id and l.move_id = $1)
      limit 1`,
    [legal.move_id],
  )
).rows[0];

if (!otherForm) {
  fail('no form lacking the legal move — cannot test form-change guard');
} else {
  let rejected = false;
  try {
    await db.query('update team_slot set form_id = $1, species_dex_number = $2 where team_id = $3 and slot = 1', [
      otherForm.id,
      otherForm.species_dex_number,
      teamId,
    ]);
  } catch (err) {
    rejected = err.message.includes('form_learnset');
    if (!rejected) fail(`wrong error on form change: ${err.message}`);
  }
  if (!rejected) fail(`form change to ${otherForm.id} was accepted with an unknown move`);
  else console.log(`ok   form change rejected (${otherForm.id})`);
}

// 4) view ต้องไม่มี violation เหลือ
const violations = await db.query('select * from v_team_slot_move_violation');
if (violations.rows.length !== 0) fail(`v_team_slot_move_violation returned ${violations.rows.length} row(s)`);
else console.log('ok   v_team_slot_move_violation is empty');

await db.query('delete from team where id = $1', [teamId]);

if (!triggerOk) process.exitCode = 1;
