# STEP 2 — DATABASE SCHEMA DESIGN

**ออกแบบเมื่อ:** 2026-12-04 · **อ้างอิง:** [`../research/01-formats-and-regulations.md`](../research/01-formats-and-regulations.md), [`../research/02-conflict-resolution.md`](../research/02-conflict-resolution.md)
**DB:** PostgreSQL 16+ · **ยังไม่เขียน application code**

---

## 1. หลักการออกแบบ (บังคับ)

1. **สองแกนแยกกัน**
   - `regulation` → eligibility (โปเกมอน/move/ability/item ที่อนุญาต) และผูกกับ **event**
   - `game_version` → ค่าจริง (power/accuracy/PP), learnset, ราคา VP
2. **หน่วยหลักของ roster คือ `pokemon_form`** (base, regional, Mega แยก record) — Species Clause ใช้ `species_dex_number`
3. **ไม่เก็บตัวเลขสรุป** (จำนวน species/Mega/item) — ทำเป็น view
4. **ทุก record ที่เป็น competitive fact มี provenance**: `source_id`, `data_version`, `last_verified_at`, `status`
5. **Eligible list คือ ban list** — ไม่มีตาราง ban แยก
6. **ไม่มี `tera_type`** ใน v1 (Terastallization ยังไม่เข้าเกม — ดู C5)
7. **Stat Points 66 / 32 ต่อ stat**, ไม่มี EV/IV/Nature แบบเดิม — Nature = `stat_alignment`
8. **Item Clause / Species Clause / Mega 1 ตัวต่อทีม** ถูกบังคับด้วย constraint

---

## 2. ER Overview

```
source ─┬─ regulation ─┬─ season
        │              ├─ battle_rule ── battle_format
        │              ├─ regulation_form ── pokemon_form ── species
        │              ├─ regulation_move ── move
        │              ├─ regulation_item ── item
        │              └─ regulation_ability ── ability
        ├─ game_version ─┬─ move_version_data
        │                ├─ form_learnset
        │                └─ training_cost
        ├─ event ── regulation_id + game_version_id
        └─ sync_run ── sync_issue

pokemon_form ── form_ability
pokemon_form ── stat_alignment (ค่าเริ่มต้น/ที่ใช้ได้)
type ── type_effectiveness

team ── team_slot ── team_slot_move
team ── team_analysis ── analysis_finding

translation (entity_kind, entity_id, field, locale)
```

---

## 3. DDL

```sql
create extension if not exists pg_trgm;
-- UUID ใช้ gen_random_uuid() (built-in ตั้งแต่ PG13) ไม่ต้อง uuid-ossp

-- ---------------------------------------------------------------- provenance

create table source (
  id          text primary key,           -- 'official-champions', 'official-vgc-handbook',
                                          -- 'serebii', 'victory-road', 'smogon', 'bulbapedia',
                                          -- 'dataset-ccby', 'championsbattledata', 'pokedb-tokyo', 'itlibra'
  name        text not null,
  url         text,
  license     text,
  priority    smallint not null check (priority between 1 and 3),  -- 1 official, 2 verified community, 3 secondary
  terms_ok    boolean not null default false,
  notes       text
);

create type verification_status as enum
  ('VERIFIED', 'PROPOSED', 'ASSUMPTION', 'NEEDS_VERIFICATION');

create table sync_run (
  id             bigserial primary key,
  source_id      text references source(id),
  started_at     timestamptz not null default now(),
  finished_at    timestamptz,
  status         text not null default 'running'
                 check (status in ('running','succeeded','failed','partial')),
  rows_upserted  integer not null default 0,
  rows_rejected  integer not null default 0,
  log            text
);

create table sync_issue (
  id           bigserial primary key,
  sync_run_id  bigint references sync_run(id) on delete cascade,
  entity_kind  text not null,
  entity_id    text,
  field        text,
  detail       text not null,
  status       verification_status not null default 'NEEDS_VERIFICATION',
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------- versions

create table game_version (
  id           text primary key,          -- '1.0.0' ... '1.3.0'
  released_at  date not null,
  is_current   boolean not null default false,
  notes        text
);

create unique index on game_version (is_current) where is_current;

-- ---------------------------------------------------------------- regulation

create table regulation (
  id               text primary key,      -- 'M-A' .. 'M-D'
  series           text not null default 'M',
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  game_version_id  text references game_version(id),
  status           verification_status not null default 'VERIFIED',
  source_id        text references source(id),
  last_verified_at timestamptz,
  check (starts_at < ends_at)
);

create table season (
  id               text primary key,      -- 'M-1' .. 'M-9'
  regulation_id    text not null references regulation(id),
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  source_id        text references source(id),
  last_verified_at timestamptz,
  check (starts_at < ends_at)
);

create table battle_format (
  id        text primary key,            -- 'SINGLE', 'DOUBLE', 'VGC' (is_vgc = true)
  name_en   text not null,
  is_vgc    boolean not null default false
);

-- กฎถูกเก็บเป็นข้อมูล ไม่ใช่ค่าคงที่ในโค้ด
create table battle_rule (
  regulation_id     text not null references regulation(id),
  format_id         text not null references battle_format(id),
  team_size_min     smallint not null,
  team_size_max     smallint not null,
  pick_count        smallint not null,    -- Single 3, Double 4
  level             smallint not null default 50,
  your_time_sec     integer,             -- 420
  team_preview_sec  integer,             -- 90
  turn_time_sec     integer,             -- 45
  game_time_sec     integer,             -- 1200 (VGC)
  species_clause    boolean not null default true,
  item_clause       boolean not null default true,
  source_id         text references source(id),
  last_verified_at  timestamptz,
  primary key (regulation_id, format_id)
);

-- ---------------------------------------------------------------- events (C6)

create table event (
  id               text primary key,     -- '2027-las-vegas-regional'
  name             text not null,
  starts_on        date not null,
  ends_on          date,
  region           text,
  regulation_id    text references regulation(id),   -- event-level override
  game_version_id  text references game_version(id), -- patch in effect
  team_sheet       text check (team_sheet in ('OPEN','CLOSED')),
  best_of          smallint,
  source_id        text references source(id),
  notes            text
);

-- ---------------------------------------------------------------- types

create table type (
  id       text primary key,
  name_en  text not null,
  name_th  text
);

create table type_effectiveness (
  attacking_type text not null references type(id),
  defending_type text not null references type(id),
  multiplier     numeric(4,2) not null,
  primary key (attacking_type, defending_type)
);

-- ---------------------------------------------------------------- Pokémon

create table species (
  dex_number  integer primary key,
  name_en     text not null,
  name_ja     text,
  category    text not null default 'NORMAL'
              check (category in ('NORMAL','PARADOX','SUB_LEGENDARY','LEGENDARY','RESTRICTED_LEGENDARY','MYTHICAL','ULTRA_BEAST')),
  generation  smallint
);

create table pokemon_form (
  id                text primary key,              -- '{dex}-{form}', เช่น '0006-01'
  species_dex_number integer not null references species(dex_number),
  name_en           text not null,
  form_name         text not null default 'Default',
  is_mega           boolean not null default false,
  mega_of_form_id   text references pokemon_form(id),
  type1             text not null references type(id),
  type2             text references type(id),
  base_hp           smallint,
  base_atk          smallint,
  base_def          smallint,
  base_spa          smallint,
  base_spd          smallint,
  base_spe          smallint,
  is_obtainable     boolean not null default true, -- false = transfer/gift-only (เช่น Eternal Flower Floette)
  data_version      text references game_version(id),
  source_id         text references source(id),
  last_verified_at  timestamptz,
  check (is_mega = (mega_of_form_id is not null))
);

create index on pokemon_form using gin (name_en gin_trgm_ops);
create index on pokemon_form (species_dex_number);

create table ability (
  id               text primary key,      -- showdown-style slug
  name_en          text not null,
  description_en   text,
  introduced_in    text references game_version(id),
  source_id        text references source(id),
  last_verified_at timestamptz
);

create table form_ability (
  form_id    text not null references pokemon_form(id) on delete cascade,
  ability_id text not null references ability(id),
  slot       smallint not null check (slot between 1 and 3),
  is_hidden  boolean not null default false,
  primary key (form_id, ability_id)
);

-- ---------------------------------------------------------------- moves

create table move (
  id        text primary key,
  name_en   text not null,
  name_th   text,
  type_id   text references type(id),
  category  text not null check (category in ('PHYSICAL','SPECIAL','STATUS')),
  target    text,
  flags     text[] not null default '{}'
);

create index on move using gin (name_en gin_trgm_ops);

-- ค่าจริงผูกกับ patch ไม่ใช่ค่าคงที่
create table move_version_data (
  move_id           text not null references move(id) on delete cascade,
  game_version_id   text not null references game_version(id),
  power             smallint,
  accuracy          smallint,
  pp                smallint,
  priority          smallint not null default 0,
  secondary_chance  smallint,
  effect            text,
  status            verification_status not null default 'VERIFIED',
  source_id         text references source(id),
  last_verified_at  timestamptz,
  primary key (move_id, game_version_id)
);

-- Bulbapedia ✔/✘ (move ที่ใช้ได้ในเกม)
create table move_availability (
  move_id          text primary key references move(id) on delete cascade,
  is_usable        boolean not null,
  data_version     text references game_version(id),
  source_id        text references source(id),
  last_verified_at timestamptz
);

-- learnset ต่อ form ต่อ patch
create table form_learnset (
  form_id          text not null references pokemon_form(id) on delete cascade,
  move_id          text not null references move(id),
  data_version     text not null references game_version(id),
  source_id        text references source(id),
  last_verified_at timestamptz,
  primary key (form_id, move_id, data_version)
);

-- ---------------------------------------------------------------- items

create table item (
  id               text primary key,
  name_en          text not null,
  name_th          text,
  category         text,                 -- HELD / BERRY / MEGA_STONE / SEED / ...
  effect           text,
  is_held          boolean not null default true,
  introduced_in    text references game_version(id),
  source_id        text references source(id),
  last_verified_at timestamptz
);

-- ---------------------------------------------------------------- stat system

create table stat_alignment (
  id             text primary key,       -- 'Adamant', ...
  name_en        text not null,
  name_th        text,
  increased_stat text check (increased_stat in ('hp','atk','def','spa','spd','spe')),
  decreased_stat text check (decreased_stat in ('hp','atk','def','spa','spd','spe')),
  status         verification_status not null default 'NEEDS_VERIFICATION', -- จำนวน 21 vs 25 ยังค้าง (R4)
  source_id      text references source(id)
);

-- ---------------------------------------------------------------- eligibility

create table regulation_form (
  regulation_id    text not null references regulation(id) on delete cascade,
  form_id          text not null references pokemon_form(id) on delete cascade,
  is_eligible      boolean not null default true,
  mega_allowed     boolean not null default false,
  restriction      text,                 -- เผื่ออนาคต (ไม่ใช้ ban table แยก, ดู C8)
  source_id        text references source(id),
  last_verified_at timestamptz,
  primary key (regulation_id, form_id)
);

create table regulation_move (
  regulation_id text not null references regulation(id) on delete cascade,
  move_id       text not null references move(id) on delete cascade,
  is_legal      boolean not null default true,
  primary key (regulation_id, move_id)
);

create table regulation_item (
  regulation_id    text not null references regulation(id) on delete cascade,
  item_id          text not null references item(id) on delete cascade,
  is_legal         boolean not null default true,
  source_id        text references source(id),   -- snapshot นี้มาจากไหน (migration 005)
  last_verified_at timestamptz,                  -- วันที่ดึง listing ของ regulation นี้
  primary key (regulation_id, item_id)
);
create index on regulation_item (item_id);

create table regulation_ability (
  regulation_id text not null references regulation(id) on delete cascade,
  ability_id    text not null references ability(id) on delete cascade,
  is_legal      boolean not null default true,
  primary key (regulation_id, ability_id)
);

-- ---------------------------------------------------------------- costs (C7)

create table training_cost (
  game_version_id text not null references game_version(id),
  kind            text not null check (kind in ('STAT_POINT','MOVE','STAT_ALIGNMENT','ABILITY')),
  vp_cost         integer not null,
  status          verification_status not null default 'NEEDS_VERIFICATION',
  source_id       text references source(id),
  last_verified_at timestamptz,
  primary key (game_version_id, kind)
);

-- ---------------------------------------------------------------- teams

create table team (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  format_id      text references battle_format(id),
  regulation_id  text references regulation(id),   -- เป้าหมายที่ทีมถูกสร้าง
  owner_id       text,                            -- null = local/anonymous (ยังไม่มี auth)
  is_public      boolean not null default false,
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table team_slot (
  team_id            uuid not null references team(id) on delete cascade,
  slot               smallint not null check (slot between 1 and 6),
  form_id            text not null references pokemon_form(id),
  species_dex_number integer not null references species(dex_number),
  ability_id         text references ability(id),
  item_id            text references item(id),
  stat_alignment_id  text references stat_alignment(id),
  sp_hp   smallint not null default 0 check (sp_hp   between 0 and 32),
  sp_atk  smallint not null default 0 check (sp_atk  between 0 and 32),
  sp_def  smallint not null default 0 check (sp_def  between 0 and 32),
  sp_spa  smallint not null default 0 check (sp_spa  between 0 and 32),
  sp_spd  smallint not null default 0 check (sp_spd  between 0 and 32),
  sp_spe  smallint not null default 0 check (sp_spe  between 0 and 32),
  mega_form_id       text references pokemon_form(id),
  primary key (team_id, slot),
  unique (team_id, species_dex_number),                    -- Species Clause (ทุก form ของ species เดียวกัน)
  check (sp_hp + sp_atk + sp_def + sp_spa + sp_spd + sp_spe <= 66),
  check (mega_form_id is null or mega_form_id <> form_id)
);

create table team_slot_move (
  team_id   uuid not null,
  slot      smallint not null,
  move_slot smallint not null check (move_slot between 1 and 4),
  move_id   text not null references move(id),
  primary key (team_id, slot, move_slot),
  unique (team_id, slot, move_id),
  foreign key (team_id, slot) references team_slot(team_id, slot) on delete cascade
);

-- Item Clause: ไม่มี item ซ้ำในทีม (partial unique)
create unique index on team_slot (team_id, item_id) where item_id is not null;

-- ---------------------------------------------------------------- analysis (Step 4/5)

create table team_analysis (
  id             uuid primary key default gen_random_uuid(),
  team_id        uuid not null references team(id) on delete cascade,
  format_id      text references battle_format(id),
  regulation_id  text references regulation(id),
  engine_version text not null,
  created_at     timestamptz not null default now()
);

create table analysis_finding (
  id           bigserial primary key,
  analysis_id  uuid not null references team_analysis(id) on delete cascade,
  category     text not null,           -- TYPE_COVERAGE, SHARED_WEAKNESS, SPEED_CONTROL, ROLE_GAP, ...
  severity     text not null check (severity in ('INFO','WARN','CRITICAL')),
  subject_kind text,                    -- 'form' | 'team'
  subject_id   text,
  payload      jsonb not null
);

-- ---------------------------------------------------------------- i18n (TH/EN)

create table translation (
  entity_kind text not null,            -- 'pokemon_form','move','ability','item','stat_alignment'
  entity_id   text not null,
  field       text not null,            -- 'name','description','effect'
  locale      text not null check (locale in ('th','en')),
  value       text not null,
  status      verification_status not null default 'PROPOSED',
  source_id   text references source(id),
  updated_at  timestamptz not null default now(),
  primary key (entity_kind, entity_id, field, locale)
);

-- ---------------------------------------------------------------- derived views

create view v_regulation_roster_count as
select r.id as regulation_id,
       count(*) filter (where rf.is_eligible and not f.is_mega) as species_forms,
       count(*) filter (where rf.is_eligible and f.is_mega)     as mega_forms,
       count(*) filter (where rf.is_eligible)                   as battle_forms,
       count(*) filter (where rf.mega_allowed)                  as mega_allowed_forms
from regulation r
join regulation_form rf on rf.regulation_id = r.id
join pokemon_form f     on f.id = rf.form_id
group by r.id;

-- snapshot coverage ต่อ regulation (migration 005)
-- item_rows = 0 แปลว่า "ยังไม่มี snapshot ของ item" ไม่ใช่ "ไม่มี item ที่ legal"
create view v_regulation_snapshot_coverage as
select r.id as regulation_id,
       (select count(*) from regulation_form f    where f.regulation_id  = r.id) as form_rows,
       (select count(*) from regulation_move mv   where mv.regulation_id = r.id) as move_rows,
       (select count(*) from regulation_ability a where a.regulation_id  = r.id) as ability_rows,
       (select count(*) from regulation_item i    where i.regulation_id  = r.id) as item_rows,
       (select string_agg(distinct i.source_id, ',') from regulation_item i
         where i.regulation_id = r.id)                                             as item_source_ids,
       (select min(i.last_verified_at) from regulation_item i
         where i.regulation_id = r.id)                                             as item_verified_at
from regulation r;

-- ทางเดียวที่ควรอ่าน item legality: ระบุ regulation เสมอ
create view v_regulation_item_legal as
select i.regulation_id, i.item_id, it.name_en, i.is_legal, i.source_id, i.last_verified_at
from regulation_item i
join item it on it.id = i.item_id;
```

---

## 4. กฎที่ DDL บังคับไม่ได้ → ต้องใช้ trigger / application

| กฎ | เหตุผล |
|---|---|
| `mega_form_id` ต้องเป็น Mega **ของ** `form_id` | check ข้ามตาราง (`pokemon_form.mega_of_form_id`) → trigger `trg_team_slot_mega_base` |
| Mega ได้เฉพาะเมื่อ `regulation_form.mega_allowed` | ขึ้นกับ regulation ของทีม → ตรวจใน service layer ตอน validate |
| move ทั้ง 4 ต้องอยู่ใน `form_learnset` ของ `data_version` | **บังคับแล้วใน DB** (migration `005_team_move_validation.sql`): trigger `team_slot_move_learnset_check` |
| เปลี่ยน `team_slot.form_id` แล้ว move เดิมต้องยังอยู่ใน learnset | **บังคับแล้วใน DB**: trigger `team_slot_form_learnset_check` |
| move ต้อง `move_availability.is_usable = true` และ `regulation_move.is_legal` | ขึ้นกับ regulation ที่ทีมเลือก → validation job |
| ability ต้องอยู่ใน `form_ability` และ `regulation_ability.is_legal` | validation job |
| item ต้อง `regulation_item.is_legal` ของ **regulation ของทีม** | validation job — snapshot มีเฉพาะ M-C (ดู §4.1, §10) |
| ทีมต้องมี 6 ช่องเมื่อบันทึกเป็นทีมแข่ง | application (ผู้ใช้ร่างทีมไม่ครบได้ระหว่างแก้) |
| `battle_rule.pick_count` ≤ จำนวน slot | ตรวจตอน analysis |

> หลัก: constraint ที่ SQL บังคับได้ → บังคับใน DB; ที่ขึ้นกับ regulation/version → ใช้ validator ตัวเดียว (`validate_team(team_id, regulation_id, format_id)`) เพื่อไม่ให้กฎกระจาย

### 4.1 สิ่งที่บังคับใน DB แล้ว (migration `005_team_move_validation.sql`)

- `move_in_form_learnset(form_id, move_id)` — helper SQL (stable) ตรวจ `form_learnset` ที่ `removed_in is null`
- trigger `team_slot_move_learnset_check` — `BEFORE INSERT OR UPDATE OF team_id, slot, move_id` บน `team_slot_move`; move ที่ไม่อยู่ใน learnset ของฟอร์มใน slot → `raise exception ... errcode 'check_violation'`
- trigger `team_slot_form_learnset_check` — `BEFORE UPDATE OF form_id` บน `team_slot`; เปลี่ยนฟอร์มแล้วมี move เดิมหลุด learnset ไม่ได้
- view `v_team_slot_move_validation` — ทุก slot move + `in_form_learnset` (boolean) + `move_name_en`
- view `v_team_slot_move_violation` — เฉพาะแถวที่ผิด (ต้องว่างเสมอ)

ตรวจทั้งฐานได้โดยไม่ต้อง insert: `select * from v_team_slot_move_violation;`
(`bun scripts/db-check.mjs` ทดสอบทั้งกรณี legal ผ่าน / illegal ถูกปฏิเสธ / เปลี่ยนฟอร์มถูกปฏิเสธ)

**ยังไม่บังคับใน DB:** regulation/format ที่ขึ้นกับ `team.regulation_id` (mega allowed, `regulation_move`/`regulation_item`/`regulation_ability`, `move_availability`) → อยู่ใน `validate_team()` ของ Step 3 แล้ว (migration `007`, ดู `docs/design/02-team-validation.md`)

---

## 5. สิ่งที่ **ไม่เก็บ** ในฐานข้อมูล

- จำนวน species / Mega / item รวม (ดู C1–C3) → derived view
- `tera_type` (C5) → ไม่มีใน v1
- ban list (C8) → ใช้ `regulation_form.is_eligible`
- "regulation ปัจจุบัน" เป็นค่าคงที่ → query จาก `starts_at`/`ends_at`
- EV / IV / Nature แบบเดิม → ใช้ `stat_points` + `stat_alignment`
- ราคา VP เป็นค่าคงที่ → `training_cost` ต่อ version

---

## 6. Source → Table mapping (สำหรับ ingestion ใน Step 2)

| ข้อมูล | Source หลัก | Source รอง | ตาราง |
|---|---|---|---|
| Regulation dates / seasons | official Pokémon HOME news, Serebii | Victory Road, MetaVGC | `regulation`, `season` |
| Battle rules (team size, timers, clauses) | Victory Road, VGC Handbook | Serebii | `battle_rule` |
| Roster ต่อ regulation | in-game Check Rules snapshot, Serebii roster | OpSports, community dataset | `regulation_form`, `pokemon_form`, `species` |
| Move availability ✔/✘ | Bulbapedia availability list | Serebii Attackdex Champions | `move_availability` |
| Move values / PP | Serebii updated attacks, Bulbapedia | official patch notes | `move_version_data` |
| Learnsets | Serebii, community dataset | Showdown data | `form_learnset` |
| Abilities | Serebii Ability Database | community dataset | `ability`, `form_ability` |
| Items | Serebii Item Listing | Serebii regulation pages | `item`, `regulation_item` |
| Stat alignment | Serebii / Game8 | — | `stat_alignment` |
| Training costs | Serebii Training | in-game (ปิด R2) | `training_cost` |
| Events / ruleset per event | Victory Road calendar, Play! Pokémon | official championships site | `event` |
| Thai translations | glossary ของเราเอง | — | `translation` |

---

## 7. ลำดับงานของ Step 2 (เมื่อเริ่มลงมือจริง)

1. สร้าง migration ชุดแรก: `source`, `game_version`, `regulation`, `season`, `battle_format`, `battle_rule`
2. Seed 4 regulations (M-A…M-D) + seasons M-1…M-9 + battle rules 2 format ต่อ regulation
3. Seed `type` (18) + `type_effectiveness` (324)
4. นำเข้า `species` + `pokemon_form` (base/regional/Mega) จาก dataset CC BY 4.0 แล้ว mark `data_version = 1.2.0` เป็นจุดเริ่ม
5. นำเข้า `ability`, `form_ability`, `move`, `move_version_data`, `move_availability`, `form_learnset`, `item`
6. Snapshot `regulation_form` / `regulation_move` / `regulation_item` / `regulation_ability` สำหรับ M-D (และ M-C สำหรับ event)
7. เพิ่ม `event` (Las Vegas 2027 = M-C, v1.3)
8. ตรวจ `v_regulation_roster_count` กับ Serebii roster เพื่อยืนยันว่าตัวเลขที่ได้สอดคล้อง (ไม่ hardcode)
9. เปิด `sync_issue` สำหรับทุก record ที่ `status <> VERIFIED` เพื่อให้ UI/AI แสดงป้ายได้ — **ทำแล้ว** (migration `006`, seed `025`: 553 issue)

---

## 8. คำถามที่ต้องตอบก่อนเขียน ingestion (ไม่บล็อก DDL)

- R2 ราคา VP ปัจจุบัน → ต้องเปิดเกม (Training confirmation screen)
- R4 จำนวน Stat Alignment (21 vs 25) → in-game list
- R5 item legal ทั้งหมดของ M-D → in-game + Serebii
- R1 move ใหม่ 10 ตัว → Serebii Attackdex / in-game

---

## 9. ภาคผนวก — ปรับ schema ตาม research 03 (moves/items/abilities)

> มาจาก [`../research/03-moves-items-abilities.md`](../research/03-moves-items-abilities.md)

```sql
alter table item
  add column acquisition text not null default 'SHOP'
      check (acquisition in ('BEGINNING','SHOP','EVENT','MEGA_STONE')),
  add column vp_price integer;            -- 700 / 1,000 / 2,000 VP (Frontier Shop)

alter table move_version_data
  add column flags text[] not null default '{}',   -- slicing / sound / punching / bullet / wind / contact / biting / powder ต่อ version
  add column crit_stage smallint not null default 0;

create table ability_version_data (
  ability_id      text not null references ability(id) on delete cascade,
  game_version_id text not null references game_version(id),
  effect          text not null,
  status          verification_status not null default 'VERIFIED',
  source_id       text references source(id),
  primary key (ability_id, game_version_id)
);

alter table form_learnset
  add column removed_in text references game_version(id);  -- audit เมื่อ move ถูกถอดจาก movepool
```

**PP:** `move_version_data.pp` ใช้ค่า Champions ตรง ๆ (8/12/16/20 จาก SV 5/10/15/20+) — ห้าม derive จาก SV ที่ runtime

**ข้อที่ยังไม่ยืนยันใน schema นี้:** จำนวน move/item ที่ legal ทั้งหมด (M1–M6) — ต้องดึงเพิ่มก่อน seed

---

## 10. สถานะการรันจริง (2026-12-04)

- รันบน **PostgreSQL 16.4** (portable build) ที่ `127.0.0.1:55432`, database `champs`, role `champs`
- `db/migrations/001_schema.sql`, `002_search.sql` + `db/seeds/001_base.sql`: apply ผ่านทั้งหมด
- จำนวน row ที่ได้จริง (ตรงกับที่ตรวจด้วย PGlite ก่อนหน้า):

| ตาราง | rows |
|---|---|
| source | 21 |
| game_version | 8 |
| regulation | 4 |
| season | 4 |
| battle_rule | 12 |
| event | 1 |
| type | 18 |
| type_effectiveness | 324 |
| species | 250 |
| pokemon_form | 351 |
| regulation_form | 351 |
| regulation_move | 517 |
| regulation_ability | 212 |
| training_cost | 4 |
| field_provenance | 7305 |
| sync_issue | 2699 |
| ability | 212 |
| ability_version_data | 37 |
| form_ability | 676 |
| stat_alignment | 21 |
| form_learnset | 22282 |
| item | 57 |
| regulation_item | 57 |
| move | 519 |
| move_version_data | 350 |
| move_availability | 350 |

`v_regulation_roster_count` → M-D: species_forms 264, mega_forms 86, battle_forms 351, mega_allowed_forms 78

**(2026-12-08) นำเข้า roster จาก Serebii** (`serebii-roster-champions` + `serebii-pokedex-champions`, seed `026`):
form 351 (mega 86), species 250, ability +175, move +169, item +9, learnset 22,282 row, `form_ability` 676
— ทั้งหมด `PROPOSED`; form ที่มีอยู่เดิมไม่ถูกแก้; ค่าที่ขัดกันเปิด `sync_issue` (เช่น Whirlwind type: DB flying vs Serebii normal)

**Snapshot regulation (Step 2 ข้อ 6):** `regulation_form` = 28 (M-D), `regulation_move` = 324, `regulation_ability` = 37 — มาจากการ derive (ไม่ใช่รายการทางการ) จึงเป็น `PROPOSED`; `regulation_item` ยังเป็นของ M-C (48) เท่านั้น; M-C roster ไม่มีใน `regulation_form` จึงยังทำ snapshot M-C ไม่ได้

**การแยก snapshot ต่อ regulation (migration `005` + seed `024`):** `regulation_item` มี `source_id`/`last_verified_at` แล้ว (M-C = `serebii`, 2026-12-04) และมี `field_provenance` 48 row; ตรวจ coverage ได้จาก `v_regulation_snapshot_coverage`:

| regulation | forms | moves | abilities | items | item source |
|---|---|---|---|---|---|
| M-A | 0 | 0 | 0 | 0 | — |
| M-B | 0 | 0 | 0 | 0 | — |
| M-C | 0 | 0 | 0 | 48 | serebii |
| M-D | 28 | 324 | 37 | 0 | — |

→ **ห้ามอ่าน item ของ M-C เป็นของ M-D**: item legality ต้องอ่านผ่าน `v_regulation_item_legal` โดยระบุ `regulation_id` และ `item_rows = 0` หมายถึง "ยังไม่มี snapshot" ไม่ใช่ "ไม่มี item ที่ legal"

**วิธีรัน:** Docker → `bash scripts/db-migrate.sh && bash scripts/db-seed.sh` · local → `bash scripts/db-local.sh bootstrap` (ติดตั้ง/เริ่ม/สร้าง DB ให้เอง)

---

## 11. Provenance ระดับ field (migration `003_provenance.sql`)

ตรวจได้ทีละ field ว่า "ยืนยันจากแหล่ง" หรือ "เราเติมเอง":

```sql
create table field_provenance (
  entity_kind text not null,               -- 'item' | 'move' | 'move_version_data' | ...
  entity_id   text not null,
  field       text not null,
  source_id   text not null references source(id),
  status      verification_status not null,
  notes       text,
  primary key (entity_kind, entity_id, field)
);
```

- `retrieved_at timestamptz not null default now()` (migration `004_provenance_retrieved_at.sql`) — วันที่ดึงข้อมูลของแต่ละ field; row เดิม backfill เป็น `2026-12-04T00:00:00Z`
- view `v_row_provenance` สรุปต่อ row: จำนวน field ทั้งหมด / verified / unverified
- source `author-knowledge` (priority 3) = ค่าที่เราเติมเอง

**การแบ่งที่ใส่ไปจริง (หลังยืนยันจาก Serebii Attackdex — seeds 004–010)**

| entity_kind | source | status | fields |
|---|---|---|---|
| item | serebii | VERIFIED | 240 (name_en, acquisition, vp_price, is_held, effect × 48) |
| item | author-knowledge | PROPOSED | 48 (category) |
| move | serebii | VERIFIED | 62 (name_en) |
| move | serebii-attackdex | VERIFIED | 161 (type_id 56, category 56, flags 49) |
| move | bulbapedia | VERIFIED | 8 (flags: slicing 3, sound 5) |
| move | serebii-attackdex-champions | VERIFIED | 3168 (288 move × 11 field: name_en/type_id/category/power/accuracy/pp/priority/crit_stage/secondary_chance/target/flags) |
| move_version_data | serebii-attackdex-champions | VERIFIED | 288 (power/accuracy/pp/priority/secondary_chance/flags/crit_stage) |
| move_availability | serebii-attackdex-champions | VERIFIED | 288 (is_usable) |
| move | author-knowledge | PROPOSED | 17 (type_id 6, category 6, flags 5) |
| move_version_data | serebii | VERIFIED | 219 (power/accuracy/pp/secondary_chance/effect ที่มีค่า) |
| move_version_data | serebii | NEEDS_VERIFICATION | 2 (rock-slide accuracy + secondary_chance) |
| move_version_data | author-knowledge | PROPOSED | 121 (priority และ crit_stage ที่ไม่ได้มาจากแหล่ง) |
| ability | serebii | VERIFIED | 74 (name_en + effect × 37) |
| pokemon_form | serebii | VERIFIED | 55 (base_stats 28 + abilities 27) |
| form_learnset | serebii-attackdex-learners | VERIFIED | 1647 (move_id × 28 form — ตาราง Standard Moves ในหน้า Pokédex Champions; Mega 4 form สืบทอดจากร่างปกติ) |
| regulation_move | derived-regulation-snapshot | PROPOSED | 324 (union ของ regulation_form × form_learnset — ยังไม่มีรายการ move ต่อ regulation จากแหล่งโดยตรง) |
| regulation_ability | derived-regulation-snapshot | PROPOSED | 37 (union ของ regulation_form × form_ability) |
| regulation_item | serebii | VERIFIED | 48 (`is_legal` ของ M-C — ยืนยันว่า "อยู่ใน listing"; หน้า listing ถูกตัดบางส่วน จึงยังไม่ยืนยันความครบถ้วน) |
| pokemon_form (roster/type), regulation_form, regulation_item, regulation_ability, regulation_move | serebii-roster-champions | PROPOSED | 1285 |
| pokemon_form.base_stats, form_ability, form_learnset | serebii-pokedex-champions | PROPOSED | 860 |

รวม 7305 row (seeds 005–014 เป็น UPDATE, 015–026 เพิ่ม row ใหม่)

- source `serebii-attackdex-learners` = Serebii Attackdex Champions learner lists (`attackdex-champions/<move>.shtml`), ใช้ invert move → Pokémon
- seed 019–020 ดึงจากหน้า move 62 หน้า (ไม่มี fail) และ intersection กับ 28 form ได้ 141 row; Mega 4 form ไม่มีในรายชื่อ (สืบทอดจากร่างปกติ 26 row) → 167 row
- seed 021–022 ขยายเป็น move 350 ตัว (เพิ่ม 288 จากหน้า Attackdex รายตัว) และ `form_learnset` 1647 row — เทียบกับรายชื่อ Standard Moves ของทุก form แล้วตรงกัน 100%
- ตรวจ false positive: 6 หน้าเทียบรายชื่อทั้งหน้า vs เฉพาะหลังหัวข้อ → ต่างกัน 0 (ไม่มีลิงก์ nav ปลอม)
- หน้า Pokédex (`pokedex-champions/<name>`) ใช้เป็นแหล่งรายชื่อ move ต่อ form (Standard Moves); pokemon-zone เป็นข้อมูล SV ไม่ใช่ Champions → ไม่ใช้; PokéBase (per-form: Grumpig 109 / Flamigo 54) ยังไม่ได้ใช้เพราะตัวเลขมากกว่าที่มีในหน้า Pokédex Champions ของ Serebii

- ตรวจ cover: `items_missing_name=0`, `moves_missing_type=0`
- source `serebii-attackdex` = Serebii Attackdex Champions (`attackdex-champions/` Type Listings, Physical/Special/Other, หน้า move รายตัว)

**ข้อยกเว้นที่ยังค้าง:** Chilly Reception, Last Respects, Revival Blessing, Shed Tail, Trailblaze (5) —
มีชื่อใน Champions Attackdex nav แต่หน้าไม่มีตารางสถิติ/ตาราง flag ของ Champions (ลิงก์กลับไป `attackdex-sv`) จึงคง type/category/flags เป็น PROPOSED
· Grav Apple ยังคง type/category เป็น PROPOSED (หน้าโหลดไม่ผ่านทุกครั้ง) แต่ flags = VERIFIED แล้ว

**คำศัพท์ของ `move.flags`**: `slicing` · `sound` · `punching` · `bullet` · `wind` · `contact` · `biting` · `powder`

- seed 014 ตั้งต้น 6 ค่า (slicing/sound/punching/bullet/wind/contact); seed 021 ขยายเป็น 8 ค่า เพราะหน้า Attackdex Champions ระบุ `Biting Move` และ `Powder Move` ชัดเจน
- คอลัมน์เป็น `text[]` ไม่มี CHECK constraint จึงไม่ต้องมี migration ใหม่ — ค่าที่ไม่รู้จักคือ `'{}'` เช่นเดิม

| flag | move |
|---|---|
| contact | 114 |
| sound | 17 |
| bullet | 14 |
| slicing | 14 |
| wind | 8 |
| biting | 7 |
| punching | 6 |
| powder | 0 |

- 192 move ที่ยืนยันว่า “ไม่มี flag” เก็บเป็น `'{}'` (หน้า Attackdex ไม่ได้ทำเครื่องหมาย Yes ไว้)
- `move.flags` กับ `move_version_data.flags` ต้องตรงกัน — seed 014 (ชุดเดิม) และ seed 021 (288 move ใหม่) อัปเดตทั้งสองตาราง (ตรวจแล้ว mismatch = 0)
- seed 021 เก็บ flag จากตาราง `Physical Contact / Sound-Type / Punch Move / Biting Move / Slicing Move / Bullet-Type / Wind Move / Powder Move` ของทุกหน้า
- `field_provenance.notes` ของ `flags` เก็บค่าที่บันทึกจริง (เช่น `หน้า move: contact`)

**Abilities / Base stats / Learnset / Stat Alignment (seed 015–018)**

| ตาราง | rows | ที่มา |
|---|---|---|
| ability | 37 | Serebii Pokédex Champions — "Abilities" line + คำอธิบาย |
| ability_version_data | 37 | effect = คำอธิบาย Serebii (paraphrase อังกฤษ) เวอร์ชัน 1.3.0 |
| form_ability | 47 | 27 form (จาก 28) — เรียง slot 1..3 ตามลำดับที่ Serebii แสดง |
| stat_alignment | 21 | pokechamps + thegamer (ตรงกัน) — Champions ตัด neutral nature เหลือ Serious |
| form_learnset | 1647 | ตาราง Standard Moves ของหน้า Pokédex Champions ทุก form; Mega 4 form สืบทอดจากร่างปกติ |

- base stats ของทั้ง 28 form อัปเดตลง `pokemon_form` (base_hp..base_spe, data_version 1.3.0)
- `is_hidden` = false ทุกแถว: Serebii ไม่ระบุ hidden slot
- Mega Tatsugiri (0978-02) ยังไม่มี ability — หน้าไม่แสดง line ของ Mega
- **Learnset ครบทุก move ต่อ form แล้ว**: seed 021 เพิ่ม move ที่ขาด 288 ตัว → `move` = 350, `form_learnset` = 1647 row / 28 form; ตรวจกับรายชื่อในหน้า Pokédex Champions ทุก form แล้วตรงกัน 100% (missing = extra = 0)
- Move ที่เพิ่มทั้ง 288 ตัวมาจากหน้า Attackdex Champions รายตัว (288/288 หน้าโหลดสำเร็จ, INCOMPLETE/FAIL = 0)
- `move.target` ของ 62 row เดิมเป็น null; row ใหม่เก็บ token จาก "Pokémon Hit in Battle" (normalize เป็น ASCII ตัวพิมพ์ใหญ่ เช่น `SELECTED_TARGET`, `OPPONENTS_SIDE`, `ALL_ADJACENT_POKEMON`) — 79 row ยังไม่มี target เพราะหน้าไม่แสดงค่านี้
- `accuracy = 101` = "—" (ไม่พลาด) ตามธรรมเนียมข้อมูลเดิม 18 row; STATUS move เก็บ `power` เป็น null
- `effect` ไม่ได้เก็บจากหน้า Attackdex ใน seed นี้ (ไม่คัดลอกข้อความจากแหล่ง)
- VP เปลี่ยน Stat Alignment: 200 (pokemon-france อ้าง Serebii) vs 500 (champsdex) → `training_cost` STAT_ALIGNMENT = NEEDS_VERIFICATION

**ข้อขัดแย้งที่บันทึกไว้:** Rock Slide — `Updated Attacks` ระบุ 95% / 20% แต่หน้า Rock-type list ระบุ 90% / 30%
→ `move_version_data.accuracy` และ `secondary_chance` ของ `rock-slide@1.3.0` เป็น `NEEDS_VERIFICATION`, ค่าใน DB ยังใช้ 95/20

**แก้ข้อมูลที่ยืนยันแล้วพบว่าผิด:** Growth เป็นธาตุ `grass` (เดิม seed ไว้ `normal`), Whirlwind speed priority `-6` (เดิม 0)
- **move ที่ type/category/flags เป็น PROPOSED ทุกตัว** เพราะหน้ารายการที่ดึงมาไม่มีคอลัมน์ type — ต้องยืนยันก่อนใช้เป็นข้อเท็จจริงหรือคำนวน type coverage
- **crit_stage ของ Crabhammer/Slash = VERIFIED** (Serebii ระบุ crit boost), ที่เหลือ PROPOSED

---

## 12. `sync_issue` — ป้ายข้อมูลที่ยังไม่ยืนยัน (Step 2 ข้อ 9)

migration `006_sync_issue_views.sql` + seed `025_sync_issues.sql` เปิด issue ให้ทุก record ที่ `status <> VERIFIED`:

| entity_kind | status | issues | ที่มา |
|---|---|---|---|
| regulation_move | PROPOSED | 324 | derive จาก `regulation_form` × `form_learnset` |
| move_version_data | PROPOSED | 121 | priority / crit_stage ที่เราเติมเอง |
| item | PROPOSED | 48 | `category` ที่เราเติมเอง |
| regulation_ability | PROPOSED | 37 | derive จาก `regulation_form` × `form_ability` |
| move | PROPOSED | 17 | type/category/flags ของ 6 move ที่หน้าโหลดไม่ผ่าน |
| training_cost | NEEDS_VERIFICATION | 4 | VP ขัดกัน (200 vs 500) |
| move_version_data | NEEDS_VERIFICATION | 2 | Rock Slide accuracy / secondary_chance |
| **รวม (ก่อน import roster)** | | **553** | |

seed `026` เพิ่มอีก 2,146 issue จาก form/ability/learnset/regulation ที่นำเข้าใหม่ — **รวม 2,699**

- `sync_run_id` เป็น null ทุกราย (ข้อมูลมาจาก seed ไม่ใช่ sync run จริง)
- view `v_open_issue_summary` — นับตาม `entity_kind` + `status`
- view `v_open_issue` — รายการเปิดพร้อม `detail` ให้ UI/AI แสดงป้าย
- `bun scripts/db-check.mjs` ตรวจว่า field ที่ `status <> VERIFIED` ทุกตัวมี `sync_issue` ตรงกัน (missing = 0)
- ค่า PROPOSED ยังคง **ห้ามใช้เป็นข้อเท็จจริงหรือคำนวณ type coverage** — issue เหล่านี้คือรายการที่ต้องปิดก่อนใช้คำนวณ
