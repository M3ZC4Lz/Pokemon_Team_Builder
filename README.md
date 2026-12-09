# Pokémon Champions AI Team Builder

- แผน: `plan.md` · research: `docs/research/*` · schema: `docs/design/01-schema.md`
- Step 2 ทำแล้ว: schema + seed (sources, versions, regulations, seasons, battle rules, types, M-D roster, items, moves, field-level provenance, `sync_issue`)
- Roster M-D จาก Serebii (seed `026`, 2026-12-08): 351 form (mega 86), 250 species, 519 move, 212 ability, 57 item, learnset 22,282 row — ทั้งหมด PROPOSED
  (`python scripts/import-champions-roster.py --emit db/seeds/026_champions_roster_m_d.sql --full`)

## Docker (postgres:16)

```bash
docker compose up -d db
bash scripts/db-migrate.sh
bash scripts/db-seed.sh
```

container `champs-db`, host port **55432**, db/user `champs`

## Local PostgreSQL 16 (ไม่ต้อง Docker)

```bash
bash scripts/db-local.sh bootstrap   # ติดตั้ง + เริ่ม + สร้าง role/db + migrate + seed
bash scripts/db-local.sh status
bash scripts/db-local.sh stop
bash scripts/db-local.sh destroy     # ลบ data dir (เก็บ binaries ไว้)
```

- binaries + data เก็บใน `~/.champs-pg` (`CHAMPS_PG_ROOT` เปลี่ยนได้, `PG_VERSION` / `PGPORT` ปรับได้)
- `bootstrap` เขียน `.env.db` (ถูก ignore) ซึ่ง `db-migrate.sh` / `db-seed.sh` อ่านอัตโนมัติ
- `psql` ไม่อยู่ใน PATH: ใช้ `~/champs-pg/pgsql/bin/psql` หรือ `. ./.env.db` ก่อน

## ตรวจ SQL แบบไม่ต้องมี server

```bash
bun scripts/db-check.mjs
```

## Team validation (Step 3 service layer)

```bash
bun scripts/validate-team.ts <team-id> --lang=en   # ตรวจทีม + ป้าย sync_issue
bun scripts/test-team-validation.ts                # test (transaction + rollback)
bun scripts/test-team-service.ts                   # test create/save/duplicate/import/export
```

- กฎ/รหัส finding: `docs/design/02-team-validation.md`
- Team service (`src/teams/service.ts`): `docs/design/03-team-service.md`

## AI service (Step 5 service layer)

```ts
import { createAiService, createKnowledgeRetriever } from './src/ai';
import { createLlmProviderFromEnv } from './src/llm';

const svc = createAiService({
  retriever: await createKnowledgeRetriever(),
  llm: createLlmProviderFromEnv(), // null if no API key -> structured-only mode
});
const res = await svc.ask({ query: '...', lang: 'en', teamId });
```

- LLM providers (OpenAI / Anthropic / Gemini) are swappable via `LLM_PROVIDER` env var; no keys are hard-coded.
- RAG uses an in-memory keyword retriever by default; `DatabaseRetriever` / `CompositeRetriever` add Champions DB facts.
- Recommendations are rule-based and cite DB candidates; DB-derived facts are marked unverified (PROPOSED).
- Gate: `bun scripts/test-ai.ts`

## Advisors (Step 6 service layer)

```ts
import { createAdvisorService } from './src/advisors';
const adv = createAdvisorService({ client });
const recs = await adv.pokemon({ teamTypes: [['fire']], regulationId: 'M-D', limit: 5 });
const team = await adv.architect({ mustHave: ['Flygon'], style: 'balance', format: 'single', regulationId: 'M-D' });
```

- Gate: `bun scripts/test-advisors.ts`

## Provenance

ทุก field ของ item/move มี record ใน `field_provenance`:
`serebii` = อ่านจาก Serebii, `author-knowledge` = เราเติมเอง (PROPOSED) — **ห้ามใช้ค่า PROPOSED เป็นข้อเท็จจริงหรือคำนวณ type coverage**

ดูภาพรวมต่อ row: `select * from v_row_provenance where has_unverified;`
