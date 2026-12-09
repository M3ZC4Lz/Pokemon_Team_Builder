import { db } from '../src/db';
import { createAdvisorService } from '../src/advisors';

let passed = 0;
let failed = 0;

function check(name: string, cond: boolean) {
  if (cond) { passed++; console.log(`  ok   ${name}`); }
  else { failed++; console.log(`  FAIL ${name}`); }
}

let dbOk = true;
let client: any;
try {
  client = db() as any;
  await client`select 1`;
} catch {
  dbOk = false;
}

if (!dbOk) {
  console.log('DB not available; skipping advisor tests');
  process.exit(0);
}

const svc = createAdvisorService({ client });

// Test 1: Pokémon advisor
console.log('Test 1: Pokémon advisor');
{
  const recs = await svc.pokemon({ teamTypes: [['fire']], regulationId: 'M-D', limit: 5 });
  check('returns candidates', recs.length > 0);
  check('has formId/name', !!recs[0].formId && !!recs[0].name);
  check('has reason', recs[0].reason.length > 0);
  const filtered = await svc.pokemon({ desiredType: 'water', regulationId: 'M-D', limit: 3 });
  check('desiredType filter works', filtered.every((r: any) => r.types.map((t: string) => t.toLowerCase()).includes('water')));
}

// Test 2: Item advisor
console.log('Test 2: Item advisor');
{
  const recs = await svc.items({ regulationId: 'M-D', limit: 5 });
  check('returns items', recs.length > 0);
  check('item has id/name', !!recs[0].itemId && !!recs[0].name);
  const dupRecs = await svc.items({ regulationId: 'M-D', teamItems: [recs[0].itemId], limit: 5 });
  check('duplicate detection runs', dupRecs.length > 0);
}

// Test 3: Ability advisor
console.log('Test 3: Ability advisor');
{
  const recs = await svc.abilities({ pokemonName: 'Flygon', regulationId: 'M-D' });
  check('returns abilities', recs.length > 0);
  check('ability has id', !!recs[0].abilityId);
}

// Test 4: Moveset advisor
console.log('Test 4: Moveset advisor');
{
  const rec = await svc.moveset({ pokemonName: 'Flygon', regulationId: 'M-D' });
  check('returns recommendation', !!rec);
  check('has moves', (rec?.moves.length ?? 0) > 0);
  check('at most 4 moves', (rec?.moves.length ?? 0) <= 4);
}

// Test 5: Team architect
console.log('Test 5: Team architect');
{
  const res = await svc.architect({ mustHave: ['Flygon'], style: 'balance', format: 'single', regulationId: 'M-D' });
  check('returns team', res.team.length > 0);
  check('team has 6 or fewer', res.team.length <= 6);
  check('slots numbered', res.team[0].slot === 1);
  check('has rationale', res.rationale.length > 0);
}

// Test 6: Doubles moveset includes Protect and spread/speed handling
console.log('Test 6: Doubles moveset');
{
  const rec = await svc.moveset({ pokemonName: 'Flygon', format: 'double', regulationId: 'M-D' });
  check('returns recommendation', !!rec);
  const names = (rec?.moves ?? []).map((m: any) => m.name.toLowerCase());
  check('has protect/detect', names.some((n: string) => /protect|detect/.test(n)));
  check('at most 4 moves', (rec?.moves.length ?? 0) <= 4);
}

// Test 7: Item scoring regulation-aware (M-D has 57 items)
console.log('Test 7: Item scoring');
{
  const recs = await svc.items({ regulationId: 'M-D', format: 'single', limit: 10 });
  check('returns items', recs.length > 0);
  check('items have evidence with regulation', recs[0].evidence.some((e: string) => /Regulation/.test(e)));
  const dupRecs = await svc.items({ regulationId: 'M-D', format: 'single', teamItems: [recs[0].itemId], limit: 10 });
  const dupItem = dupRecs.find((r: any) => r.itemId === recs[0].itemId);
  check('duplicate item flagged low priority', !dupItem || dupItem.priority === 'low');
  const dblRecs = await svc.items({ regulationId: 'M-D', format: 'double', limit: 5 });
  check('doubles items returned', dblRecs.length > 0);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);