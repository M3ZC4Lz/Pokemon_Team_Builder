// CLI: ตรวจทีมหนึ่งทีมด้วย validate_team() + ป้าย sync_issue
// ใช้: bun scripts/validate-team.ts <team-id> [--lang=en] [--json]
// exit 1 เมื่อมี finding ระดับ CRITICAL

import { closeDb } from '../src/db';
import { validateTeam } from '../src/validation/team';

const args = process.argv.slice(2);
const teamId = args.find((a) => !a.startsWith('--'));
const lang = args.includes('--lang=en') ? 'en' : 'th';
const asJson = args.includes('--json');

if (!teamId) {
  console.error('usage: bun scripts/validate-team.ts <team-id> [--lang=en] [--json]');
  process.exit(2);
}

const result = await validateTeam(teamId, { lang });

if (asJson) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`team ${result.teamId} — ${result.ok ? 'OK' : 'INVALID'}`);
  console.log(
    `findings: ${result.summary.critical} critical, ${result.summary.warn} warn, ${result.summary.info} info | badges: ${result.badges.length}`,
  );

  if (result.findings.length) {
    console.log('\nfindings:');
    for (const f of result.findings) {
      const where = f.subjectId ? ` ${f.subjectKind}:${f.subjectId}` : '';
      const field = f.field ? ` (${f.field})` : '';
      console.log(`  [${f.severity}] ${f.code}${where}${field} — ${f.message}`);
    }
  }

  if (result.badges.length) {
    console.log('\nunverified data badges:');
    for (const b of result.badges) {
      const where = b.slot === null ? b.scope : `slot ${b.slot}${b.moveSlot ? `/move ${b.moveSlot}` : ''}`;
      console.log(`  ${where}: ${b.entityKind} ${b.entityId}.${b.field} [${b.status}]`);
    }
  }
}

await closeDb();
process.exit(result.ok ? 0 : 1);
