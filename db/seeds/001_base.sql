-- Seed พื้นฐาน — ข้อมูลที่ยืนยันได้ ณ 2026-12-04 (M-D / v1.3.0)
-- อ้างอิง: docs/research/01..03

-- ---------------------------------------------------------------- sources

insert into source (id, name, url, license, priority, terms_ok, notes) values
  ('official-champions', 'Pokémon Champions (official)', 'https://champions.pokemon.com/', null, 1, true, 'แหล่งจริงขั้นสูงสุด'),
  ('official-vgc-handbook', 'Play! Pokémon VGC Tournament Handbook', 'https://www.pokemon.com/static-assets/content-assets/cms2/pdf/play-pokemon/rules/play-pokemon-vgc-tournament-handbook-en.pdf', null, 1, true, 'กฎแข่งขันทางการ'),
  ('official-pokemon-news', 'Pokémon.com news / Pokémon HOME news', 'https://www.pokemon.com/us/news/', null, 1, true, 'patch notes / regulation announcements'),
  ('play-pokemon', 'Play! Pokémon (official X)', 'https://x.com/playpokemon', null, 1, true, 'ประกาศ event-level regulation'),
  ('serebii', 'Serebii.net — Pokémon Champions', 'https://www.serebii.net/pokemonchampions/', null, 2, false, 'ต้องขออนุญาตก่อนใช้เชิงพาณิชย์'),
  ('victory-road', 'Victory Road', 'https://victoryroad.pro/champions-regulations/', null, 2, false, ''),
  ('smogon', 'Smogon Champions dex', 'https://www.smogon.com/dex/champions/', null, 2, false, 'กฎ Smogon ไม่ใช่ทางการ'),
  ('bulbapedia', 'Bulbapedia', 'https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Champions', 'CC BY-SA 4.0', 2, true, 'ต้อง attribute + share-alike'),
  ('dataset-ccby', 'pokemon-champions-data (community)', 'https://github.com/otterlyclueless/pokemon-champions-data', 'CC BY 4.0', 2, true, 'seed data — เก่ากว่า M-D'),
  ('championsbattledata', 'Pokemon Champions Battle Data', 'https://championsbattledata.com/api_guide', null, 2, false, 'ต้องอ่าน terms'),
  ('pokedb-tokyo', 'Battle Database Champions', 'https://champs.pokedb.tokyo/guide/opendata', null, 2, false, ''),
  ('itlibra', 'PokéKit open data', 'https://poke.itlibra.com/en/opendata', null, 2, false, '')
on conflict (id) do nothing;

-- ---------------------------------------------------------------- game versions
-- จาก Bulbapedia version history

insert into game_version (id, released_at, is_current, notes) values
  ('1.0.0', '2026-04-08', false, 'launch (Switch)'),
  ('1.0.3', '2026-04-23', false, 'bug fixes'),
  ('1.1.0', '2026-06-17', false, 'mobile launch + M-B data'),
  ('1.1.4', '2026-07-08', false, 'bug fixes'),
  ('1.1.5', '2026-08-05', false, 'bug fixes'),
  ('1.2.0', '2026-09-09', false, 'M-C; movepool removals; PP changes'),
  ('1.2.2', '2026-10-07', false, 'bug fixes'),
  ('1.3.0', '2026-12-02', true,  'M-D; balance patch')
on conflict (id) do nothing;

-- ---------------------------------------------------------------- regulations

insert into regulation (id, starts_at, ends_at, game_version_id, source_id, last_verified_at) values
  ('M-A', '2026-04-08T00:00:00Z', '2026-06-17T01:59:00Z', '1.0.0', 'victory-road', '2026-12-04T00:00:00Z'),
  ('M-B', '2026-06-17T02:00:00Z', '2026-09-09T01:59:00Z', '1.1.0', 'serebii',      '2026-12-04T00:00:00Z'),
  ('M-C', '2026-09-09T02:00:00Z', '2026-12-02T01:59:00Z', '1.2.0', 'serebii',      '2026-12-04T00:00:00Z'),
  ('M-D', '2026-12-02T02:00:00Z', '2027-03-03T01:59:00Z', '1.3.0', 'serebii',      '2026-12-04T00:00:00Z')
on conflict (id) do nothing;

-- seasons ที่ยืนยันช่วงเวลาได้ (M-6 ถึง M-9); M-1..M-5 ยังไม่มีแหล่งยืนยัน
insert into season (id, regulation_id, starts_at, ends_at, source_id, last_verified_at) values
  ('M-6', 'M-C', '2026-09-09T02:00:00Z', '2026-10-07T01:59:00Z', 'serebii', '2026-12-04T00:00:00Z'),
  ('M-7', 'M-C', '2026-10-07T02:00:00Z', '2026-11-04T01:59:00Z', 'serebii', '2026-12-04T00:00:00Z'),
  ('M-8', 'M-C', '2026-11-04T02:00:00Z', '2026-12-02T01:59:00Z', 'serebii', '2026-12-04T00:00:00Z'),
  ('M-9', 'M-D', '2026-12-02T02:00:00Z', '2027-01-06T01:59:00Z', 'serebii', '2026-12-04T00:00:00Z')
on conflict (id) do nothing;

-- ---------------------------------------------------------------- formats & rules

insert into battle_format (id, name_en, is_vgc) values
  ('SINGLE', 'Single Battle', false),
  ('DOUBLE', 'Double Battle', false),
  ('VGC',    'VGC Double Battle', true)
on conflict (id) do nothing;

insert into battle_rule
  (regulation_id, format_id, team_size_min, team_size_max, pick_count,
   level, your_time_sec, team_preview_sec, turn_time_sec, game_time_sec, source_id)
select r.id, f.id,
       case f.id when 'SINGLE' then 3 else 4 end,
       6,
       case f.id when 'SINGLE' then 3 else 4 end,
       50, 420, 90, 45,
       case when f.is_vgc then 1200 else null end,
       'serebii'
from regulation r
cross join battle_format f
on conflict (regulation_id, format_id) do nothing;

-- ---------------------------------------------------------------- events (C6)

insert into event (id, name, starts_on, ends_on, region, regulation_id, game_version_id, team_sheet, best_of, source_id, notes) values
  ('2027-las-vegas-regional', '2027 Las Vegas Regional Championships', '2026-12-04', '2026-12-06', 'US',
   'M-C', '1.3.0', 'OPEN', 3, 'play-pokemon',
   'Play! Pokémon ยืนยันว่าอีเวนต์นี้ใช้ Regulation M-C แม้ v1.3.0 มีผลแล้ว')
on conflict (id) do nothing;

-- ---------------------------------------------------------------- types (+ Thai)

insert into type (id, name_en, name_th) values
  ('normal','Normal','ปกติ'), ('fire','Fire','ไฟ'), ('water','Water','น้ำ'),
  ('electric','Electric','ไฟฟ้า'), ('grass','Grass','พืช'), ('ice','Ice','น้ำแข็ง'),
  ('fighting','Fighting','ต่อสู้'), ('poison','Poison','พิษ'), ('ground','Ground','พื้นดิน'),
  ('flying','Flying','บิน'), ('psychic','Psychic','จิต'), ('bug','Bug','แมลง'),
  ('rock','Rock','หิน'), ('ghost','Ghost','ผี'), ('dragon','Dragon','มังกร'),
  ('dark','Dark','มืด'), ('steel','Steel','เหล็ก'), ('fairy','Fairy','เทพ')
on conflict (id) do nothing;

insert into translation (entity_kind, entity_id, field, locale, value, status, source_id)
select 'type', id, 'name', 'th', name_th, 'VERIFIED', 'official-champions'
from type
on conflict (entity_kind, entity_id, field, locale) do nothing;

-- ---------------------------------------------------------------- type chart

insert into type_effectiveness (attacking_type, defending_type, multiplier)
select a.id, d.id, 1.0 from type a cross join type d
on conflict (attacking_type, defending_type) do nothing;

with exceptions (atk, def, mult) as (values
  ('normal','rock',0.5),('normal','ghost',0),('normal','steel',0.5),
  ('fire','fire',0.5),('fire','water',0.5),('fire','grass',2),('fire','ice',2),('fire','bug',2),('fire','rock',0.5),('fire','dragon',0.5),('fire','steel',2),
  ('water','fire',2),('water','water',0.5),('water','grass',0.5),('water','ground',2),('water','rock',2),('water','dragon',0.5),
  ('electric','water',2),('electric','electric',0.5),('electric','grass',0.5),('electric','ground',0),('electric','flying',2),('electric','dragon',0.5),
  ('grass','fire',0.5),('grass','water',2),('grass','grass',0.5),('grass','poison',0.5),('grass','ground',2),('grass','flying',0.5),('grass','bug',0.5),('grass','rock',2),('grass','dragon',0.5),('grass','steel',0.5),
  ('ice','fire',0.5),('ice','water',0.5),('ice','grass',2),('ice','ice',0.5),('ice','ground',2),('ice','flying',2),('ice','dragon',2),('ice','steel',0.5),
  ('fighting','normal',2),('fighting','ice',2),('fighting','poison',0.5),('fighting','flying',0.5),('fighting','psychic',0.5),('fighting','bug',0.5),('fighting','rock',2),('fighting','ghost',0),('fighting','dark',2),('fighting','steel',2),('fighting','fairy',0.5),
  ('poison','grass',2),('poison','poison',0.5),('poison','ground',0.5),('poison','rock',0.5),('poison','ghost',0.5),('poison','steel',0),('poison','fairy',2),
  ('ground','fire',2),('ground','electric',2),('ground','grass',0.5),('ground','poison',2),('ground','flying',0),('ground','bug',0.5),('ground','rock',2),('ground','steel',2),
  ('flying','electric',0.5),('flying','grass',2),('flying','fighting',2),('flying','bug',2),('flying','rock',0.5),('flying','steel',0.5),
  ('psychic','fighting',2),('psychic','poison',2),('psychic','psychic',0.5),('psychic','dark',0),('psychic','steel',0.5),
  ('bug','fire',0.5),('bug','grass',2),('bug','fighting',0.5),('bug','poison',0.5),('bug','flying',0.5),('bug','psychic',2),('bug','ghost',0.5),('bug','dark',2),('bug','steel',0.5),('bug','fairy',0.5),
  ('rock','fire',2),('rock','ice',2),('rock','fighting',0.5),('rock','ground',0.5),('rock','flying',2),('rock','bug',2),('rock','steel',0.5),
  ('ghost','normal',0),('ghost','psychic',2),('ghost','ghost',2),('ghost','dark',0.5),
  ('dragon','dragon',2),('dragon','steel',0.5),('dragon','fairy',0),
  ('dark','fighting',0.5),('dark','psychic',2),('dark','ghost',2),('dark','dark',0.5),('dark','fairy',0.5),
  ('steel','fire',0.5),('steel','water',0.5),('steel','electric',0.5),('steel','ice',2),('steel','rock',2),('steel','steel',0.5),('steel','fairy',2),
  ('fairy','fire',0.5),('fairy','fighting',2),('fairy','poison',0.5),('fairy','dragon',2),('fairy','dark',2),('fairy','steel',0.5)
)
update type_effectiveness te
set multiplier = e.mult
from exceptions e
where te.attacking_type = e.atk and te.defending_type = e.def;

-- ---------------------------------------------------------------- M-D roster (Serebii, v1.3.0)

insert into species (dex_number, name_en, category) values
  (326,'Grumpig','NORMAL'), (330,'Flygon','NORMAL'), (335,'Zangoose','NORMAL'),
  (336,'Seviper','NORMAL'), (352,'Kecleon','NORMAL'), (377,'Regirock','SUB_LEGENDARY'),
  (378,'Regice','SUB_LEGENDARY'), (379,'Registeel','SUB_LEGENDARY'),
  (380,'Latias','SUB_LEGENDARY'), (381,'Latios','SUB_LEGENDARY'),
  (474,'Porygon-Z','NORMAL'), (485,'Heatran','SUB_LEGENDARY'),
  (486,'Regigigas','LEGENDARY'), (615,'Cryogonal','NORMAL'),
  (638,'Cobalion','SUB_LEGENDARY'), (639,'Terrakion','SUB_LEGENDARY'),
  (640,'Virizion','SUB_LEGENDARY'), (658,'Greninja','NORMAL'),
  (894,'Regieleki','SUB_LEGENDARY'), (895,'Regidrago','SUB_LEGENDARY'),
  (945,'Grafaiai','NORMAL'), (973,'Flamigo','NORMAL'),
  (977,'Dondozo','NORMAL'), (978,'Tatsugiri','NORMAL')
on conflict (dex_number) do nothing;

insert into pokemon_form (id, species_dex_number, name_en, form_name, type1, type2, data_version, source_id, last_verified_at) values
  ('0326-01',326,'Grumpig','Default','psychic',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0330-01',330,'Flygon','Default','ground','dragon','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0335-01',335,'Zangoose','Default','normal',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0336-01',336,'Seviper','Default','poison',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0352-01',352,'Kecleon','Default','normal',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0377-01',377,'Regirock','Default','rock',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0378-01',378,'Regice','Default','ice',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0379-01',379,'Registeel','Default','steel',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0380-01',380,'Latias','Default','dragon','psychic','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0381-01',381,'Latios','Default','dragon','psychic','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0474-01',474,'Porygon-Z','Default','normal',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0485-01',485,'Heatran','Default','fire','steel','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0486-01',486,'Regigigas','Default','normal',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0615-01',615,'Cryogonal','Default','ice',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0638-01',638,'Cobalion','Default','steel','fighting','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0639-01',639,'Terrakion','Default','rock','fighting','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0640-01',640,'Virizion','Default','grass','fighting','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0658-02',658,'Greninja','Battle Bond','water','dark','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0894-01',894,'Regieleki','Default','electric',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0895-01',895,'Regidrago','Default','dragon',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0945-01',945,'Grafaiai','Default','poison','normal','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0973-01',973,'Flamigo','Default','flying','fighting','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0977-01',977,'Dondozo','Default','water',null,'1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0978-01',978,'Tatsugiri','Default','dragon','water','1.3.0','serebii','2026-12-04T00:00:00Z')
on conflict (id) do nothing;

-- Mega ใหม่ 4 ตัวของ M-D
insert into pokemon_form (id, species_dex_number, name_en, form_name, is_mega, mega_of_form_id, type1, type2, data_version, source_id, last_verified_at) values
  ('0380-02',380,'Mega Latias','Mega',true,'0380-01','dragon','psychic','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0381-02',381,'Mega Latios','Mega',true,'0381-01','dragon','psychic','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0485-02',485,'Mega Heatran','Mega',true,'0485-01','fire','steel','1.3.0','serebii','2026-12-04T00:00:00Z'),
  ('0978-02',978,'Mega Tatsugiri','Mega',true,'0978-01','dragon','water','1.3.0','serebii','2026-12-04T00:00:00Z')
on conflict (id) do nothing;

-- M-D eligibility
insert into regulation_form (regulation_id, form_id, is_eligible, mega_allowed, source_id, last_verified_at)
select 'M-D', id, true,
       id in ('0380-01','0381-01','0485-01','0978-01'),
       'serebii', '2026-12-04T00:00:00Z'
from pokemon_form
where data_version = '1.3.0'
on conflict (regulation_id, form_id) do nothing;

-- ---------------------------------------------------------------- training costs (C7)
-- ใช้ตัวเลข Serebii ปัจจุบัน แต่ยังขัดกับแหล่งสัปดาห์แรก → NEEDS_VERIFICATION

insert into training_cost (game_version_id, kind, vp_cost, status, source_id) values
  ('1.3.0','STAT_POINT',   2,   'NEEDS_VERIFICATION','serebii'),
  ('1.3.0','MOVE',         100, 'NEEDS_VERIFICATION','serebii'),
  ('1.3.0','STAT_ALIGNMENT',200,'NEEDS_VERIFICATION','serebii'),
  ('1.3.0','ABILITY',      400, 'NEEDS_VERIFICATION','serebii')
on conflict (game_version_id, kind) do nothing;
