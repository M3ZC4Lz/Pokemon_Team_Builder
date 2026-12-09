import { createTeam } from '../src/teams/service';
import { analyzeTeamById } from '../src/analysis/db-bridge';

const team = await createTeam({
  name: 'Bridge Test',
  formatId: 'SINGLE',
  regulationId: 'M-D',
  slots: [
    { formId: '0006-01', abilityId: 'blaze', itemId: 'charcoal', moves: ['flamethrower', 'air-slash', 'roost', 'will-o-wisp'], sp: { hp: 0, atk: 0, def: 0, spa: 32, spd: 2, spe: 32 } },
    { formId: '0003-01', abilityId: 'overgrow', itemId: null, moves: ['giga-drain', 'sludge-bomb', 'sleep-powder', 'synthesis'], sp: { hp: 32, atk: 0, def: 0, spa: 32, spd: 2, spe: 0 } },
    { formId: '0009-01', abilityId: 'torrent', itemId: null, moves: ['surf', 'ice-beam', 'rapid-spin', 'focus-blast'], sp: { hp: 32, atk: 0, def: 0, spa: 32, spd: 2, spe: 0 } },
    { formId: '0025-01', abilityId: 'static', itemId: null, moves: ['thunderbolt', 'volt-tackle', 'quick-attack', 'thunder-wave'], sp: { hp: 0, atk: 32, def: 0, spa: 0, spd: 2, spe: 32 } },
    { formId: '0068-01', abilityId: 'guts', itemId: null, moves: ['close-combat', 'knock-off', 'ice-punch', 'bullet-punch'], sp: { hp: 0, atk: 32, def: 0, spa: 0, spd: 2, spe: 32 } },
    { formId: '0094-01', abilityId: 'levitate', itemId: 'choice-specs', moves: ['shadow-ball', 'sludge-wave', 'focus-blast', 'trick'], sp: { hp: 0, atk: 0, def: 0, spa: 32, spd: 2, spe: 32 } },
  ],
});

console.log('team created:', team.id);

const result = await analyzeTeamById(team.id);
console.log('memberCount:', result.memberCount);
console.log('type gaps:', result.typeCoverage.gaps.join(', ') || '(none)');
console.log('critical weaknesses:', result.weakness.critical.join(', ') || '(none)');
console.log('speed controllers:', result.speedControl.controllers.map((c) => c.name).join(', ') || '(none)');
console.log('roles:', JSON.stringify(result.roles.counts));
console.log('summary:', result.summary.join(' | '));

// cleanup
import { db } from '../src/db';
await db()`delete from team where id = ${team.id}::uuid`;
console.log('cleaned up');
process.exit(0);
