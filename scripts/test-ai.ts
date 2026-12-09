import { createKnowledgeRetriever, InMemoryRetriever } from '../src/rag';
import { createLlmProvider, createLlmProviderFromEnv, listLlmProviders } from '../src/llm';
import { createRecommendationEngine } from '../src/recommendation';
import { createAiService } from '../src/ai';
import type { Team, Member } from '../src/analysis/types';
import { analyze } from '../src/analysis';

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
  };
}

// ---- Test 1: Knowledge retriever ----
console.log('Test 1: Knowledge retriever');
{
  const r = await createKnowledgeRetriever();
  const res = await r.retrieve('speed control trick room', 3);
  check('returns results', res.length > 0);
  check('top result mentions speed/trick room', /speed|trick room/i.test(res[0].chunk.content));
  const empty = await r.retrieve('zzzzqqqq', 3);
  check('no results for nonsense', empty.length === 0);
}

// ---- Test 2: InMemoryRetriever indexing ----
console.log('Test 2: InMemoryRetriever');
{
  const r = new InMemoryRetriever();
  await r.index([{ id: 'd1', source: 't', title: 'Doc', content: 'hello world', verified: true }]);
  const res = await r.retrieve('hello', 5);
  check('indexed doc retrieved', res.length === 1);
  check('verified flag preserved', res[0].chunk.verified === true);
}

// ---- Test 3: LLM factory ----
console.log('Test 3: LLM factory');
{
  check('lists openai', listLlmProviders().includes('openai'));
  check('lists anthropic', listLlmProviders().includes('anthropic'));
  check('lists gemini', listLlmProviders().includes('gemini'));
  check('fromEnv null without key', createLlmProviderFromEnv({}) === null);
  let threw = false;
  try {
    createLlmProvider({ provider: 'nope', apiKey: 'x' });
  } catch {
    threw = true;
  }
  check('unknown provider throws', threw);
  // Constructing openai without key throws
  let threw2 = false;
  try {
    createLlmProvider({ provider: 'openai' });
  } catch {
    threw2 = true;
  }
  check('openai without key throws', threw2);
}

// ---- Test 4: Recommendation engine ----
console.log('Test 4: Recommendation engine');
{
  const team: Team = {
    members: [
      makeMember({ name: 'A', types: ['fire'], item: 'Leftovers', moves: [] }),
      makeMember({ name: 'B', types: ['fire'], item: 'Leftovers', moves: [] }),
      makeMember({ name: 'C', types: ['fire'], item: 'Leftovers', moves: [] }),
    ],
    format: 'single',
    regulation: 'M-D',
  };
  const analysis = analyze(team);
  const engine = createRecommendationEngine();
  const recs = await engine.recommend({ team, analysis, format: 'single', regulationId: null });
  check('produces recommendations', recs.length > 0);
  check('item clause violation detected', recs.some((r) => r.id === 'rec-item-clause'));
  check('speed control recommendation', recs.some((r) => r.id === 'rec-speed-control'));
  check('critical weakness recommendation', recs.some((r) => r.id.startsWith('rec-weak-')));
}

// ---- Test 5: AiService without LLM/DB ----
console.log('Test 5: AiService structured-only');
{
  const r = await createKnowledgeRetriever();
  const svc = createAiService({ retriever: r, llm: null });
  const res = await svc.ask({ query: 'type coverage gaps', lang: 'en' });
  check('returns response', !!res);
  check('language en', res.language === 'en');
  check('verifiedFacts non-empty', res.verifiedFacts.length > 0);
  check('llmExplanation null', res.llmExplanation === null);
  check('metadata.retrieved > 0', res.metadata.retrieved > 0);
}

// ---- Test 6: AiService double format recs ----
console.log('Test 6: Double format recommendations');
{
  const team: Team = {
    members: [
      makeMember({ name: 'A', types: ['dragon', 'ground'], moves: [{ name: 'Earthquake', type: 'ground', category: 'PHYSICAL' }], item: 'Choice Scarf' }),
    ],
    format: 'double',
    regulation: 'M-D',
  };
  // no teamId, pass via? AiService only takes teamId. Test engine directly instead.
  const analysis = analyze(team);
  const engine = createRecommendationEngine();
  const recs = await engine.recommend({ team, analysis, format: 'double', regulationId: null });
  check('protect recommendation present', recs.some((r) => r.id === 'rec-protect'));
}

// ---- Test 7: DB retriever (guarded) ----
console.log('Test 7: DB retriever (guarded)');
{
  let dbOk = true;
  let client: any;
  try {
    const { db } = await import('../src/db');
    client = db() as any;
    await client`select 1`;
  } catch {
    dbOk = false;
  }
  if (!dbOk) {
    console.log('  skip DB not available');
  } else {
    const { DatabaseRetriever } = await import('../src/rag/retriever');
    const dr = new DatabaseRetriever({ client });
    const res = await dr.retrieve('pikachu', 5);
    check('DB retriever returns rows', res.length > 0);
    check('DB chunks unverified (PROPOSED)', res.every((r) => r.chunk.verified === false));
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);