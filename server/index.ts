import { db } from '../src/db';
import { getTeam, createTeam, saveTeam } from '../src/teams/service';
import { validateTeam } from '../src/validation/team';
import { analyzeTeamById } from '../src/analysis/db-bridge';
import { createAiService } from '../src/ai';
import { createAdvisorService } from '../src/advisors';
import { createKnowledgeRetriever } from '../src/rag';
import { createLlmProviderFromEnv } from '../src/llm';

const client = db() as any;
const knowledge = await createKnowledgeRetriever();
const ai = createAiService({ retriever: knowledge, llm: createLlmProviderFromEnv(), client });
const advisors = createAdvisorService({ client });

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

async function readBody(req: Request) {
  try { return await req.json(); } catch { return {}; }
}

const server = Bun.serve({
  port: Number(process.env.PORT || 3001),
  hostname: '127.0.0.1',
  async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname;
    const method = req.method;

    if (path === '/api/health') return json({ ok: true });

    // Teams
    if (path === '/api/teams' && method === 'GET') {
      const rows = await client`select id, name, format_id, regulation_id, created_at from team order by created_at desc limit 50`;
      return json(rows);
    }
    if (path === '/api/teams' && method === 'POST') {
      const body = await readBody(req);
      const t = await createTeam(body);
      return json(t, 201);
    }
    const teamMatch = path.match(/^\/api\/teams\/([^/]+)$/);
    if (teamMatch && method === 'GET') {
      const t = await getTeam(teamMatch[1], client);
      return json(t);
    }
    const valMatch = path.match(/^\/api\/teams\/([^/]+)\/validate$/);
    if (valMatch && method === 'POST') {
      const body = await readBody(req);
      const r = await validateTeam(valMatch[1], { client, lang: body.lang ?? 'en' });
      return json(r);
    }
    const anaMatch = path.match(/^\/api\/teams\/([^/]+)\/analysis$/);
    if (anaMatch && method === 'GET') {
      const r = await analyzeTeamById(anaMatch[1], client);
      return json(r);
    }
    const saveMatch = path.match(/^\/api\/teams\/([^/]+)$/);
    if (saveMatch && method === 'PUT') {
      const body = await readBody(req);
      const t = await saveTeam(saveMatch[1], body);
      return json(t);
    }
    // Pokemon search
    if (path === '/api/pokemon' && method === 'GET') {
      const q = (url.searchParams.get('q') || '').trim();
      const reg = url.searchParams.get('reg');
      const rows = reg
        ? await client`
            select pf.id, pf.name_en, pf.type1, pf.type2, pf.species_dex_number, rf.mega_allowed
              from pokemon_form pf
              join regulation_form rf on rf.form_id = pf.id
             where rf.regulation_id = ${reg} and rf.is_eligible = true
               and (${q === '' ? null : q}::text is null or pf.name_en ilike ${'%' + q + '%'})
             order by pf.name_en limit 30`
        : await client`
            select id, name_en, type1, type2, species_dex_number, false as mega_allowed
              from pokemon_form
             where name_en ilike ${'%' + q + '%'}
             order by name_en limit 30`;
      return json(rows);
    }
    const moveDetailMatch = path.match(/^\/api\/moves\/([^/]+)$/);
    if (moveDetailMatch && method === 'GET') {
      const rows = await client`
        select m.id, m.name_en, m.type_id, m.category, m.target, m.flags,
               mvd.power, mvd.accuracy, mvd.pp, mvd.priority, mvd.effect, mvd.secondary_chance, mvd.crit_stage
          from move m
          left join move_version_data mvd on mvd.move_id = m.id and mvd.game_version_id = (select id from game_version where is_current limit 1)
         where m.id = ${moveDetailMatch[1]} limit 1`;
      return json(rows[0] ?? null);
    }
    const abilityDetailMatch = path.match(/^\/api\/abilities\/([^/]+)$/);
    if (abilityDetailMatch && method === 'GET') {
      const rows = await client`
        select a.id, a.name_en, a.description_en, a.introduced_in,
               avd.effect
          from ability a
          left join ability_version_data avd on avd.ability_id = a.id and avd.game_version_id = (select id from game_version where is_current limit 1)
         where a.id = ${abilityDetailMatch[1]} limit 1`;
      return json(rows[0] ?? null);
    }
    const formAbMatch = path.match(/^\/api\/forms\/([^/]+)\/abilities$/);
    if (formAbMatch && method === 'GET') {
      const rows = await client`select ability_id from form_ability where form_id = ${formAbMatch[1]} order by slot`;
      return json(rows.map((r: any) => r.ability_id));
    }
    const formMovesMatch = path.match(/^\/api\/forms\/([^/]+)\/moves$/);
    if (formMovesMatch && method === 'GET') {
      const rows = await client`
        select m.id, m.name_en, m.type_id, m.category, mvd.power
          from form_learnset fl join move m on m.id = fl.move_id
          left join move_version_data mvd on mvd.move_id = m.id and mvd.game_version_id = (select id from game_version where is_current limit 1)
         where fl.form_id = ${formMovesMatch[1]} order by m.name_en`;
      return json(rows);
    }
    const formMatch = path.match(/^\/api\/forms\/([^/]+)$/);
    if (formMatch && method === 'GET') {
      const rows = await client`select id, name_en, type1, type2, species_dex_number from pokemon_form where id = ${formMatch[1]} limit 1`;
      return json(rows[0] ?? null);
    }
    // Items list
    if (path === '/api/items' && method === 'GET') {
      const reg = url.searchParams.get('reg');
      const rows = reg
        ? await client`
            select i.id, i.name_en as name, i.category, i.effect
              from item i join regulation_item ri on ri.item_id = i.id
             where ri.regulation_id = ${reg} and ri.is_legal = true
             order by i.name_en`
        : await client`select id, name_en as name, category, effect from item order by name_en`;
      return json(rows);
    }

    // Advisors
    if (path === '/api/advisors/pokemon' && method === 'POST') {
      const body = await readBody(req);
      return json(await advisors.pokemon(body));
    }
    if (path === '/api/advisors/items' && method === 'POST') {
      const body = await readBody(req);
      return json(await advisors.items(body));
    }
    if (path === '/api/advisors/moveset' && method === 'POST') {
      const body = await readBody(req);
      return json(await advisors.moveset(body));
    }
    if (path === '/api/advisors/architect' && method === 'POST') {
      const body = await readBody(req);
      return json(await advisors.architect(body));
    }

    // AI ask
    if (path === '/api/ai/ask' && method === 'POST') {
      const body = await readBody(req);
      return json(await ai.ask(body));
    }

    return new Response('Not found', { status: 404 });
  },
});

console.log(`Server listening on http://127.0.0.1:${server.port}`);