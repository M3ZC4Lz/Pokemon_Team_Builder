-- ยืนยัน type/category/flags จาก Serebii Attackdex Champions (Type Listings + Physical/Special/Other)
-- เฉพาะ move ที่ปรากฏในรายการที่อ่านได้จริง ณ 2026-12-04

insert into source (id, name, url, license, priority, terms_ok, notes) values
  ('serebii-attackdex', 'Serebii Attackdex — Pokémon Champions',
   'https://www.serebii.net/attackdex-champions/', null, 2, false,
   'Type Listings / Physical-Special-Other ใช้ยืนยัน type + category')
on conflict (id) do nothing;

-- ---------------------------------------------------------------- type + category

with verified(move_id, note) as (values
  ('accelerock',       'Rock-type list + Physical list'),
  ('acid-armor',       'Other list: Acid Armor - POISON'),
  ('acrobatics',       'Physical list: Acrobatics - FLYING'),
  ('clanging-scales',  'Special list: Clanging Scales - DRAGON'),
  ('crush-claw',       'Slicing list: Crush Claw - NORMAL, Physical'),
  ('dragon-claw',      'Slicing list: Dragon Claw - DRAGON, Physical'),
  ('heal-bell',        'Sound list: Heal Bell - NORMAL, Status'),
  ('healing-wish',     'Other list: Healing Wish - PSYCHIC'),
  ('perish-song',      'Sound list: Perish Song - NORMAL, Status'),
  ('roar',             'Sound list: Roar - NORMAL, Status'),
  ('rock-blast',       'Rock-type list + Physical list'),
  ('rock-slide',       'Rock-type list + Physical list'),
  ('screech',          'Sound list: Screech - NORMAL, Status'),
  ('sheer-cold',       'Special list: Sheer Cold - ICE'),
  ('slash',            'Slicing list: Slash - NORMAL, Physical'),
  ('struggle',         'Physical list: Struggle - NORMAL'),
  ('terrain-pulse',    'Special list: Terrain Pulse - NORMAL')
)
update field_provenance p
set source_id = 'serebii-attackdex',
    status    = 'VERIFIED',
    notes     = v.note
from verified v
where p.entity_kind = 'move'
  and p.entity_id = v.move_id
  and p.field in ('type_id', 'category');

-- ---------------------------------------------------------------- flags (Bulbapedia รายการ mechanic)

with flagged(move_id, note) as (values
  ('crush-claw',      'อยู่ในรายการ Slicing move'),
  ('dragon-claw',     'อยู่ในรายการ Slicing move'),
  ('slash',           'อยู่ในรายการ Slicing move'),
  ('clanging-scales', 'อยู่ในรายการ Sound-based move'),
  ('heal-bell',       'อยู่ในรายการ Sound-based move'),
  ('perish-song',     'อยู่ในรายการ Sound-based move'),
  ('roar',            'อยู่ในรายการ Sound-based move'),
  ('screech',         'อยู่ในรายการ Sound-based move')
)
update field_provenance p
set source_id = 'bulbapedia',
    status    = 'VERIFIED',
    notes     = f.note || ' (มี flag นี้จริง; flag อื่นยังไม่ยืนยัน)'
from flagged f
where p.entity_kind = 'move'
  and p.entity_id = f.move_id
  and p.field = 'flags';

-- ---------------------------------------------------------------- conflict ใหม่

-- Rock Slide: Updated Attacks ระบุ 95% / 20% แต่ Rock-type list ระบุ 90% / 30%
update field_provenance
set status = 'NEEDS_VERIFICATION',
    source_id = 'serebii',
    notes = 'ขัดกันภายใน Serebii: Updated Attacks = 95% / 20%, Rock-type list = 90% / 30%'
where entity_kind = 'move_version_data'
  and entity_id = 'rock-slide@1.3.0'
  and field in ('accuracy', 'secondary_chance');
