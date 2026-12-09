-- คำศัพท์ของ move.flags (ยืนยันจากหน้า move ของ Serebii Attackdex Champions)
--   slicing | sound | punching | bullet | wind | contact
-- เฉพาะ flag ที่ยืนยันแล้วเท่านั้น; ที่เหลือเป็น '{}' (ค่าเริ่มต้นของคอลัมน์)

with verified_flags(move_id, flags) as (values
  -- slicing
  ('crush-claw', '{"slicing"}'::text[]),
  ('crush-claw',      '{"slicing"}'),
  ('dragon-claw',     '{"slicing"}'::text[]),
  ('slash',           '{"slicing"}'::text[]),
  -- sound
  ('clanging-scales', '{"sound"}'::text[]),
  ('heal-bell',       '{"sound"}'::text[]),
  ('perish-song',     '{"sound"}'::text[]),
  ('roar',            '{"sound"}'::text[]),
  ('round',           '{"sound"}'::text[]),
  ('screech',         '{"sound"}'::text[]),
  ('parting-shot',    '{"sound"}'::text[]),
  -- bullet
  ('acid-spray',      '{"bullet"}'::text[]),
  ('beak-blast',      '{"bullet"}'::text[]),
  ('rock-blast',      '{"bullet"}'::text[]),
  -- wind
  ('whirlwind',       '{"wind"}'::text[]),
  -- contact
  ('accelerock',      '{"contact"}'::text[]),
  ('acrobatics',      '{"contact"}'::text[]),
  ('breaking-swipe',  '{"contact"}'::text[]),
  ('circle-throw',    '{"contact"}'::text[]),
  ('crabhammer',      '{"contact"}'::text[]),
  ('dragon-tail',     '{"contact"}'::text[]),
  ('fire-lash',       '{"contact"}'::text[]),
  ('first-impression', '{"contact"}'::text[]),
  ('flip-turn',       '{"contact"}'::text[]),
  ('guillotine',      '{"contact"}'::text[]),
  ('horn-drill',      '{"contact"}'::text[]),
  ('low-sweep',       '{"contact"}'::text[]),
  ('struggle',        '{"contact"}'::text[]),
  ('u-turn',          '{"contact"}'::text[])
)
update move m
set flags = v.flags
from verified_flags v
where m.id = v.move_id;

with verified_flags(move_id, flags) as (values
  ('crush-claw',      '{"slicing"}'::text[]),
  ('dragon-claw',     '{"slicing"}'::text[]),
  ('slash',           '{"slicing"}'::text[]),
  ('clanging-scales', '{"sound"}'::text[]),
  ('heal-bell',       '{"sound"}'::text[]),
  ('perish-song',     '{"sound"}'::text[]),
  ('roar',            '{"sound"}'::text[]),
  ('round',           '{"sound"}'::text[]),
  ('screech',         '{"sound"}'::text[]),
  ('parting-shot',    '{"sound"}'::text[]),
  ('acid-spray',      '{"bullet"}'::text[]),
  ('beak-blast',      '{"bullet"}'::text[]),
  ('rock-blast',      '{"bullet"}'::text[]),
  ('whirlwind',       '{"wind"}'::text[]),
  ('accelerock',      '{"contact"}'::text[]),
  ('acrobatics',      '{"contact"}'::text[]),
  ('breaking-swipe',  '{"contact"}'::text[]),
  ('circle-throw',    '{"contact"}'::text[]),
  ('crabhammer',      '{"contact"}'::text[]),
  ('dragon-tail',     '{"contact"}'::text[]),
  ('fire-lash',       '{"contact"}'::text[]),
  ('first-impression', '{"contact"}'::text[]),
  ('flip-turn',       '{"contact"}'::text[]),
  ('guillotine',      '{"contact"}'::text[]),
  ('horn-drill',      '{"contact"}'::text[]),
  ('low-sweep',       '{"contact"}'::text[]),
  ('struggle',        '{"contact"}'::text[]),
  ('u-turn',          '{"contact"}'::text[])
)
update move_version_data d
set flags = v.flags
from verified_flags v
where d.move_id = v.move_id
  and d.game_version_id = '1.3.0';

-- ให้ provenance บอกค่าที่บันทึกไว้ด้วย
update field_provenance p
set notes = 'หน้า move: ' || array_to_string(m.flags, ', ')
from move m
where p.entity_kind = 'move'
  and p.entity_id = m.id
  and p.field = 'flags'
  and p.status = 'VERIFIED'
  and cardinality(m.flags) > 0;
