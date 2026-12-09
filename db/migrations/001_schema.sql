-- Step 2 schema — Pokémon Champions Team Builder
-- Source of truth: docs/design/01-schema.md (+ §9 appendix from research 03)

create type verification_status as enum
  ('VERIFIED', 'PROPOSED', 'ASSUMPTION', 'NEEDS_VERIFICATION');

-- ---------------------------------------------------------------- provenance

create table source (
  id          text primary key,
  name        text not null,
  url         text,
  license     text,
  priority    smallint not null check (priority between 1 and 3),
  terms_ok    boolean not null default false,
  notes       text
);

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
  id           text primary key,          -- '1.0.0' .. '1.3.0'
  released_at  date not null,
  is_current   boolean not null default false,
  notes        text
);

create unique index game_version_one_current on game_version (is_current) where is_current;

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
  id        text primary key,            -- 'SINGLE', 'DOUBLE', 'VGC'
  name_en   text not null,
  is_vgc    boolean not null default false
);

-- กฎถูกเก็บเป็นข้อมูล ไม่ใช่ค่าคงที่ในโค้ด
create table battle_rule (
  regulation_id     text not null references regulation(id),
  format_id         text not null references battle_format(id),
  team_size_min     smallint not null,
  team_size_max     smallint not null,
  pick_count        smallint not null,   -- Single 3, Double 4
  level             smallint not null default 50,
  your_time_sec     integer,
  team_preview_sec  integer,
  turn_time_sec     integer,
  game_time_sec     integer,
  species_clause    boolean not null default true,
  item_clause       boolean not null default true,
  source_id         text references source(id),
  last_verified_at  timestamptz,
  primary key (regulation_id, format_id)
);

-- ---------------------------------------------------------------- events (C6)

create table event (
  id               text primary key,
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
              check (category in ('NORMAL','PARADOX','SUB_LEGENDARY','LEGENDARY',
                                  'RESTRICTED_LEGENDARY','MYTHICAL','ULTRA_BEAST')),
  generation  smallint
);

create table pokemon_form (
  id                text primary key,              -- '{dex}-{form}', e.g. '0006-01'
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
  is_obtainable     boolean not null default true,
  data_version      text references game_version(id),
  source_id         text references source(id),
  last_verified_at  timestamptz,
  check (is_mega = (mega_of_form_id is not null))
);

create index pokemon_form_species_idx on pokemon_form (species_dex_number);

create table ability (
  id               text primary key,
  name_en          text not null,
  description_en   text,
  introduced_in    text references game_version(id),
  source_id        text references source(id),
  last_verified_at timestamptz
);

create table ability_version_data (
  ability_id      text not null references ability(id) on delete cascade,
  game_version_id text not null references game_version(id),
  effect          text not null,
  status          verification_status not null default 'VERIFIED',
  source_id       text references source(id),
  primary key (ability_id, game_version_id)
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
  flags             text[] not null default '{}',
  crit_stage        smallint not null default 0,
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

create table form_learnset (
  form_id          text not null references pokemon_form(id) on delete cascade,
  move_id          text not null references move(id),
  data_version     text not null references game_version(id),
  removed_in       text references game_version(id),
  source_id        text references source(id),
  last_verified_at timestamptz,
  primary key (form_id, move_id, data_version)
);

-- ---------------------------------------------------------------- items

create table item (
  id               text primary key,
  name_en          text not null,
  name_th          text,
  category         text,
  effect           text,
  is_held          boolean not null default true,
  acquisition      text not null default 'SHOP'
                   check (acquisition in ('BEGINNING','SHOP','EVENT','MEGA_STONE')),
  vp_price         integer,
  introduced_in    text references game_version(id),
  source_id        text references source(id),
  last_verified_at timestamptz
);

-- ---------------------------------------------------------------- stat system

create table stat_alignment (
  id             text primary key,
  name_en        text not null,
  name_th        text,
  increased_stat text check (increased_stat in ('hp','atk','def','spa','spd','spe')),
  decreased_stat text check (decreased_stat in ('hp','atk','def','spa','spd','spe')),
  status         verification_status not null default 'NEEDS_VERIFICATION',
  source_id      text references source(id)
);

-- ---------------------------------------------------------------- eligibility

create table regulation_form (
  regulation_id    text not null references regulation(id) on delete cascade,
  form_id          text not null references pokemon_form(id) on delete cascade,
  is_eligible      boolean not null default true,
  mega_allowed     boolean not null default false,
  restriction      text,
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
  regulation_id text not null references regulation(id) on delete cascade,
  item_id       text not null references item(id) on delete cascade,
  is_legal      boolean not null default true,
  primary key (regulation_id, item_id)
);

create table regulation_ability (
  regulation_id text not null references regulation(id) on delete cascade,
  ability_id    text not null references ability(id) on delete cascade,
  is_legal      boolean not null default true,
  primary key (regulation_id, ability_id)
);

-- ---------------------------------------------------------------- costs (C7)

create table training_cost (
  game_version_id  text not null references game_version(id),
  kind             text not null check (kind in ('STAT_POINT','MOVE','STAT_ALIGNMENT','ABILITY')),
  vp_cost          integer not null,
  status           verification_status not null default 'NEEDS_VERIFICATION',
  source_id        text references source(id),
  last_verified_at timestamptz,
  primary key (game_version_id, kind)
);

-- ---------------------------------------------------------------- teams

create table team (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  format_id      text references battle_format(id),
  regulation_id  text references regulation(id),
  owner_id       text,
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
  unique (team_id, species_dex_number),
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

-- Item Clause: ห้าม item ซ้ำในทีม
create unique index team_slot_item_unique on team_slot (team_id, item_id) where item_id is not null;

-- ---------------------------------------------------------------- analysis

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
  category     text not null,
  severity     text not null check (severity in ('INFO','WARN','CRITICAL')),
  subject_kind text,
  subject_id   text,
  payload      jsonb not null
);

-- ---------------------------------------------------------------- i18n

create table translation (
  entity_kind text not null,
  entity_id   text not null,
  field       text not null,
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
