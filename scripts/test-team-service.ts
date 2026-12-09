// ทดสอบ service layer จัดการทีมกับ Postgres จริง
// ลบทิ้งด้วยชื่อ 'svc-test%' ตอนจบ (ไม่ทิ้งข้อมูลค้าง)
// ใช้: bun scripts/test-team-service.ts

import { closeDb, db } from '../src/db';
import {
  TeamServiceError,
  checkCompetitionReady,
  createTeam,
  duplicateTeam,
  exportTeam,
  exportTeamToJson,
  getTeam,
  importTeam,
  parseTeamExport,
  saveTeam,
  type SlotInput,
} from '../src/teams/service';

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

async function expectError(name: string, code: string, fn: () => Promise<unknown>) {
  try {
    await fn();
    check(name, false, 'no error thrown');
  } catch (err) {
    const got = err instanceof TeamServiceError ? err.code : `unexpected: ${(err as Error).message}`;
    check(name, got === code, got);
  }
}

try {
  // ---------------------------------------------------------------- fixtures
  const rows = (
    await sql`
      select distinct on (pf.species_dex_number)
             pf.id as form_id,
             (select fa.ability_id from form_ability fa where fa.form_id = pf.id limit 1) as ability_id,
             (select l.move_id from form_learnset l
                join regulation_move rm
                  on rm.regulation_id = 'M-D' and rm.move_id = l.move_id and rm.is_legal
               where l.form_id = pf.id
               limit 1) as move_id
        from pokemon_form pf
       where exists (select 1 from form_learnset l where l.form_id = pf.id)
       order by pf.species_dex_number`
  ).filter((r) => r.ability_id && r.move_id);

  check('fixture: at least 6 distinct species with ability + legal move', rows.length >= 6, rows.length);
  const six = rows.slice(0, 6);

  const slot = (r: (typeof six)[number], n: number): SlotInput => ({
    slot: n,
    formId: r.form_id,
    abilityId: r.ability_id,
    sp: { hp: 0, atk: 32, def: 0, spa: 32, spd: 0, spe: 2 },
    moves: [r.move_id],
  });

  const fullSlots: SlotInput[] = six.map((r, i) => slot(r, i + 1));

  // ---------------------------------------------------------------- 1: create draft
  const draft = await createTeam({
    name: 'svc-test draft',
    formatId: 'DOUBLE',
    regulationId: 'M-D',
    slots: [slot(six[0], 1)],
  });
  check('1: createTeam returns id', typeof draft.id === 'string' && draft.id.length === 36);
  check('1: draft has 1 slot / not competition', draft.slots.length === 1 && !draft.isCompetition);
  check(
    '1: species filled from form',
    draft.slots[0].formId === six[0].form_id,
    draft.slots[0],
  );
  check('1: sp roundtrip', draft.slots[0].sp.atk === 32 && draft.slots[0].sp.spe === 2, draft.slots[0].sp);
  check('1: moves roundtrip', draft.slots[0].moves[0] === six[0].move_id, draft.slots[0].moves);

  // ---------------------------------------------------------------- 2: บันทึกเป็นทีมแข่งไม่ได้ถ้าไม่ครบ 6
  await expectError('2: 1-slot team rejected as competition', 'TEAM_NOT_READY', () =>
    saveTeam(draft.id, {
      name: 'svc-test draft',
      formatId: 'DOUBLE',
      regulationId: 'M-D',
      slots: [slot(six[0], 1)],
    }, { asCompetition: true }),
  );

  const afterReject = await getTeam(draft.id);
  check('2: flag stays false after rejected save', afterReject.isCompetition === false);

  // ---------------------------------------------------------------- 3: 6 slots → ทีมแข่งได้
  const full = await saveTeam(
    draft.id,
    { name: 'svc-test full', formatId: 'DOUBLE', regulationId: 'M-D', slots: fullSlots },
    { asCompetition: true },
  );
  check('3: 6 slots saved', full.slots.length === 6);
  check('3: saved as competition', full.isCompetition === true);

  const report = await checkCompetitionReady(draft.id);
  check('3: checkCompetitionReady ok', report.ok === true, report);
  check('3: no CRITICAL findings for full team', report.findings.every((f) => f.severity !== 'CRITICAL'), report.findings);

  // ---------------------------------------------------------------- 4: duplicate
  const copy = await duplicateTeam(draft.id, 'svc-test copy');
  check('4: duplicate has new id', copy.id !== draft.id);
  check('4: duplicate copied 6 slots', copy.slots.length === 6);
  check('4: duplicate is draft, not competition', copy.isCompetition === false);
  check(
    '4: duplicate kept moves',
    copy.slots.every((s, i) => s.moves[0] === fullSlots[i].moves?.[0]),
    copy.slots.map((s) => s.moves),
  );

  // ---------------------------------------------------------------- 5: export → import
  const exported = await exportTeam(draft.id);
  check('5: export schemaVersion', exported.schemaVersion === 1);
  check('5: export has 6 slots', exported.slots.length === 6);

  const json = exportTeamToJson(exported);
  const reparsed = parseTeamExport(json);
  check('5: parseTeamExport accepts own json', reparsed.slots.length === 6);

  const imported = await importTeam(json, { name: 'svc-test imported' });
  check('5: import creates new team', imported.id !== draft.id);
  check('5: import keeps 6 slots', imported.slots.length === 6);
  check(
    '5: import keeps form/moves',
    imported.slots.every(
      (s, i) => s.formId === fullSlots[i].formId && s.moves[0] === fullSlots[i].moves?.[0],
    ),
    imported.slots,
  );
  check('5: imported team is draft', imported.isCompetition === false);

  // ---------------------------------------------------------------- 6: import ผิดรูปแบบ
  await expectError('6: bad schemaVersion rejected', 'INVALID_EXPORT', () =>
    importTeam({ schemaVersion: 99, name: 'x', slots: [] }),
  );
  await expectError('6: missing name rejected', 'INVALID_EXPORT', () =>
    importTeam({ schemaVersion: 1, slots: [] }),
  );

  // ---------------------------------------------------------------- 7: input ผิด
  await expectError('7: more than 6 slots rejected', 'TOO_MANY_SLOTS', () =>
    saveTeam(draft.id, {
      name: 'svc-test full',
      formatId: 'DOUBLE',
      regulationId: 'M-D',
      slots: [...fullSlots, slot(six[0], 7)].slice(0, 7),
    }),
  );
  await expectError('7: more than 4 moves rejected', 'TOO_MANY_MOVES', () =>
    saveTeam(draft.id, {
      name: 'svc-test full',
      formatId: 'DOUBLE',
      regulationId: 'M-D',
      slots: [{ ...slot(six[0], 1), moves: [six[0].move_id, six[0].move_id, 'tackle', 'protect', 'rest'] }],
    }),
  );
  await expectError('7: unknown form rejected', 'UNKNOWN_FORM', () =>
    saveTeam(draft.id, {
      name: 'svc-test full',
      formatId: 'DOUBLE',
      regulationId: 'M-D',
      slots: [{ formId: '9999-99', moves: [] }],
    }),
  );

  // ---------------------------------------------------------------- 8: DB ปฏิเสธข้อมูลผิด
  await expectError('8: duplicate species rejected', 'DB_REJECTED', () =>
    saveTeam(draft.id, {
      name: 'svc-test full',
      formatId: 'DOUBLE',
      regulationId: 'M-D',
      slots: [slot(six[0], 1), slot(six[0], 2)],
    }),
  );
  await expectError('8: move outside learnset rejected', 'DB_REJECTED', () =>
    saveTeam(draft.id, {
      name: 'svc-test full',
      formatId: 'DOUBLE',
      regulationId: 'M-D',
      slots: [slot(six[0], 1), { ...slot(six[1], 2), moves: ['accelerock'] }],
    }),
  );

  // ---------------------------------------------------------------- 9: team ไม่มีจริง
  await expectError('9: getTeam unknown id', 'TEAM_NOT_FOUND', () =>
    getTeam('00000000-0000-4000-8000-000000000000'),
  );
} finally {
  await sql`delete from team where name like 'svc-test%'`;
  const [left] = await sql`select count(*)::int as n from team where name like 'svc-test%'`;
  check('cleanup: no test teams left', left.n === 0, left);
  await closeDb();
}

if (failures > 0) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log('all team service checks passed');
