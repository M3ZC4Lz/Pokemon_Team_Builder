import { analyze, analyzeSingle, analyzeDouble } from '../src/analysis';
import type { Team, Member } from '../src/analysis/types';

let passed = 0;
let failed = 0;

function check(name: string, cond: boolean) {
  if (cond) {
    passed++;
    console.log(`  ok   ${name}`);
  } else {
    failed++;
    console.log(`  FAIL ${name}`);
  }
}

function makeMember(overrides: Partial<Member> & { name: string }): Member {
  return {
    name: overrides.name,
    types: overrides.types ?? ['normal'],
    stats: overrides.stats ?? { hp: 80, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 },
    ability: overrides.ability ?? 'none',
    item: overrides.item ?? null,
    nature: overrides.nature ?? 'neutral',
    moves: overrides.moves ?? [],
    evs: overrides.evs,
  };
}

function makeTeam(members: Member[], format: 'single' | 'double' = 'single'): Team {
  return { members, format, regulation: 'M-D' };
}

// ---- Test 1: Type coverage gaps ----
console.log('Test 1: Type coverage');
{
  const team = makeTeam([
    makeMember({ name: 'A', types: ['fire'], moves: [{ name: 'Flamethrower', type: 'fire', category: 'SPECIAL' }] }),
    makeMember({ name: 'B', types: ['water'], moves: [{ name: 'Surf', type: 'water', category: 'SPECIAL' }] }),
  ]);
  const r = analyzeSingle(team);
  check('fire member hits grass super-effectively', r.typeCoverage.offensive['grass'] >= 1);
  check('water member hits fire super-effectively', r.typeCoverage.offensive['fire'] >= 1);
  check('fairy has no coverage (gap)', r.typeCoverage.gaps.includes('fairy'));
  check('dragon has no coverage (gap)', r.typeCoverage.gaps.includes('dragon'));
}

// ---- Test 2: Weakness analysis ----
console.log('Test 2: Weakness');
{
  const team = makeTeam([
    makeMember({ name: 'A', types: ['fire'] }),
    makeMember({ name: 'B', types: ['fire'] }),
    makeMember({ name: 'C', types: ['fire'] }),
  ]);
  const r = analyzeSingle(team);
  check('water weakness count = 3', r.weakness.counts['water'] === 3);
  check('water is critical (3+ weak)', r.weakness.critical.includes('water'));
}

// ---- Test 3: Speed control ----
console.log('Test 3: Speed control');
{
  const team = makeTeam([
    makeMember({ name: 'A', types: ['psychic'], moves: [{ name: 'Trick Room', type: 'psychic', category: 'STATUS' }], stats: { hp: 100, atk: 50, def: 100, spa: 100, spd: 100, spe: 30 } }),
    makeMember({ name: 'B', types: ['fairy'], moves: [{ name: 'Moonblast', type: 'fairy', category: 'SPECIAL' }], stats: { hp: 70, atk: 50, def: 70, spa: 130, spd: 90, spe: 110 } }),
  ]);
  const r = analyzeSingle(team);
  check('trick room detected', r.speedControl.trickRoom === true);
  check('controller listed', r.speedControl.controllers.length === 1);
  check('B is fast tier', r.speedControl.tiers.fast.includes('B'));
  check('A is slow tier', r.speedControl.tiers.slow.includes('A'));
}

// ---- Test 4: Role distribution ----
console.log('Test 4: Roles');
{
  const team = makeTeam([
    makeMember({ name: 'Sweeper', types: ['dragon'], stats: { hp: 70, atk: 130, def: 70, spa: 70, spd: 70, spe: 120 }, moves: [{ name: 'Dragon Claw', type: 'dragon', category: 'PHYSICAL' }] }),
    makeMember({ name: 'Wall', types: ['steel'], stats: { hp: 100, atk: 50, def: 150, spa: 50, spd: 150, spe: 30 }, moves: [{ name: 'Iron Defense', type: 'steel', category: 'STATUS' }] }),
  ]);
  const r = analyzeSingle(team);
  check('sweeper classified', r.roles.roles['sweeper']?.includes('Sweeper') === true);
  check('wall classified', r.roles.roles['wall']?.includes('Wall') === true);
}

// ---- Test 5: Single vs Double dispatch ----
console.log('Test 5: Format dispatch');
{
  const members = [makeMember({ name: 'X', types: ['fire'], moves: [{ name: 'Flamethrower', type: 'fire', category: 'SPECIAL' }] })];
  const singleTeam = makeTeam(members, 'single');
  const doubleTeam = makeTeam(members, 'double');
  const sr = analyze(singleTeam);
  const dr = analyze(doubleTeam);
  check('single returns result', sr.memberCount === 1);
  check('double returns result', dr.memberCount === 1);
  check('double summary has protect info', dr.summary.some((s) => s.includes('Protect')));
}

// ---- Test 6: Double-specific spread move detection ----
console.log('Test 6: Double spread');
{
  const team = makeTeam([
    makeMember({ name: 'Garchomp', types: ['dragon', 'ground'], moves: [{ name: 'Earthquake', type: 'ground', category: 'PHYSICAL' }], stats: { hp: 108, atk: 130, def: 95, spa: 80, spd: 85, spe: 102 } }),
    makeMember({ name: 'Charizard', types: ['fire', 'flying'], moves: [{ name: 'Heat Wave', type: 'fire', category: 'SPECIAL' }], stats: { hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100 } }),
  ], 'double');
  const r = analyzeDouble(team);
  check('spread users detected', r.summary.some((s) => s.includes('Spread users: 2')));
}

// ---- Test 7: Defensive coverage ----
console.log('Test 7: Defensive');
{
  const team = makeTeam([
    makeMember({ name: 'A', types: ['steel', 'fairy'] }),
  ]);
  const r = analyzeSingle(team);
  check('steel immune to poison', r.defensive.immunities['poison'] === 1);
  check('steel resists normal', r.defensive.resists['normal'] === 1);
}

// ---- Test 8: Empty team ----
console.log('Test 8: Edge cases');
{
  const team = makeTeam([]);
  const r = analyzeSingle(team);
  check('empty team memberCount 0', r.memberCount === 0);
  check('empty team has all type gaps', r.typeCoverage.gaps.length === 18);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
