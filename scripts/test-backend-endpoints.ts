const PORT = 3017;
const BASE = `http://127.0.0.1:${PORT}/api`;

// Start server
const proc = Bun.spawn(['bun', 'server/index.ts'], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(PORT) },
  stdout: 'ignore',
  stderr: 'pipe',
});

async function waitForHealth(timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/health`);
      if (r.ok) return true;
    } catch {}
    await Bun.sleep(300);
  }
  return false;
}

async function req(path: string, init?: RequestInit) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) throw new Error(`${res.status} ${path}: ${await res.text()}`);
  return res.json();
}

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail?: string) {
  if (cond) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, detail ?? ''); }
}

async function main() {
  const healthy = await waitForHealth();
  if (!healthy) {
    console.error('Server did not become healthy');
    proc.kill();
    process.exit(1);
  }

  const mons = await req('/pokemon?reg=M-D&q=char') as any[];
  check('pokemon search returns array', Array.isArray(mons) && mons.length > 0);
  const formId = mons[0].id;
  const formName = mons[0].name_en;

  const items = await req('/items?reg=M-D') as any[];
  check('items returns array', Array.isArray(items) && items.length > 0);

  const form = await req(`/forms/${formId}`);
  check('form lookup', !!form && form.id === formId);

  const abs = await req(`/forms/${formId}/abilities`) as any[];
  check('abilities returns array', Array.isArray(abs));

  const moves = await req(`/forms/${formId}/moves`) as any[];
  check('moves returns array', Array.isArray(moves));

  const team = await req('/teams', { method: 'POST', body: JSON.stringify({ name: 'BE Test', formatId: 'SINGLE', regulationId: 'M-D', slots: [] }) }) as any;
  check('create team', !!team.id);
  const teamId = team.id;

  const updated = await req(`/teams/${teamId}`, { method: 'PUT', body: JSON.stringify({
    name: 'BE Test', formatId: 'SINGLE', regulationId: 'M-D',
    slots: [{ slot: 1, formId, abilityId: abs[0] ?? null, itemId: items[0]?.id ?? null, moves: moves.slice(0, 1).map((m: any) => m.id) }],
  }) }) as any;
  check('save slot', Array.isArray(updated.slots) && updated.slots.length === 1);

  // verify slot save end to end via GET
  const fetched = await req(`/teams/${teamId}`) as any;
  check('slot save persisted', Array.isArray(fetched.slots) && fetched.slots.length === 1 && fetched.slots[0].formId === formId);

  const val = await req(`/teams/${teamId}/validate`, { method: 'POST', body: JSON.stringify({ lang: 'en' }) }) as any;
  check('validate', typeof val.ok === 'boolean' && Array.isArray(val.findings));

  // move detail endpoint
  if (moves.length > 0) {
    const md = await req('/moves/' + moves[0].id) as any;
    check('move detail', !!md && md.id === moves[0].id && (md.power !== undefined || md.power === null));
  } else {
    check('move detail', true);
  }
  // ability detail endpoint
  if (abs.length > 0) {
    const ad = await req('/abilities/' + abs[0]) as any;
    check('ability detail', !!ad && ad.id === abs[0]);
  } else {
    check('ability detail', true);
  }

  const ana = await req(`/teams/${teamId}/analysis`) as any;
  check('analysis', typeof ana.memberCount === 'number' && ana.memberCount === 1);

  const padv = await req('/advisors/pokemon', { method: 'POST', body: JSON.stringify({ teamTypes: [], regulationId: 'M-D', format: 'single', limit: 3 }) }) as any[];
  check('advisor pokemon', Array.isArray(padv));

  const iadv = await req('/advisors/items', { method: 'POST', body: JSON.stringify({ regulationId: 'M-D', format: 'single', limit: 3 }) }) as any[];
  check('advisor items', Array.isArray(iadv));

  const madv = await req('/advisors/moveset', { method: 'POST', body: JSON.stringify({ pokemonName: formName, format: 'single', regulationId: 'M-D' }) }) as any;
  check('advisor moveset', madv === null || (madv && Array.isArray(madv.moves)));

  const aadv = await req('/advisors/architect', { method: 'POST', body: JSON.stringify({ mustHave: [], style: 'balance', format: 'single', regulationId: 'M-D' }) }) as any;
  check('advisor architect', Array.isArray(aadv.team));

  console.log(`\n${pass} passed, ${fail} failed`);
  proc.kill();
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); proc.kill(); process.exit(1); });