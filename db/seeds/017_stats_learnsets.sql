-- Base stats จากหน้า Pokédex Champions (Base Stats row) + learnset ที่อ่านได้จริง
-- ข้อจำกัด: Serebii ตัดรายการ Standard Moves ในหน้า pokédex (และหน้า /attacks ตอบ 404)
--            → form_learnset จึงมีแค่ row ที่เห็นใน extract และทำเครื่องหมาย NEEDS_VERIFICATION

with s(form_id, hp, atk, def, spa, spd, spe) as (values
  ('0326-01',  80,  45,  65,  90, 110,  80),
  ('0330-01',  80, 100,  80,  80,  80, 100),
  ('0335-01',  73, 115,  60,  60,  60,  90),
  ('0336-01',  73, 100,  60, 100,  60,  65),
  ('0352-01',  60,  90,  70,  60, 120,  40),
  ('0377-01',  80, 100, 200,  50, 100,  50),
  ('0378-01',  80,  50, 100, 100, 200,  50),
  ('0379-01',  80,  75, 150,  75, 150,  50),
  ('0380-01',  80,  80,  90, 110, 130, 110),
  ('0380-02',  80, 100, 120, 140, 150, 110),
  ('0381-01',  80,  90,  80, 130, 110, 110),
  ('0381-02',  80, 130, 100, 160, 120, 110),
  ('0474-01',  85,  80,  70, 135,  75,  90),
  ('0485-01',  91,  90, 106, 130, 106,  77),
  ('0485-02',  91, 120, 106, 175, 141,  67),
  ('0486-01', 110, 160, 110,  80, 110, 100),
  ('0615-01',  80,  50,  50,  95, 135, 105),
  ('0638-01',  91,  90, 129,  90,  72, 108),
  ('0639-01',  91, 129,  90,  72,  90, 108),
  ('0640-01',  91,  90,  72,  90, 129, 108),
  ('0658-02',  72,  95,  67, 103,  71, 122),
  ('0894-01',  80, 100,  50, 100,  50, 200),
  ('0895-01', 200, 100,  50, 100,  50,  80),
  ('0945-01',  63,  95,  65,  80,  72, 110),
  ('0973-01',  82, 115,  74,  75,  64,  90),
  ('0977-01', 150, 100, 115,  65,  65,  35),
  ('0978-01',  68,  50,  60, 120,  95,  82),
  ('0978-02',  68,  65,  90, 135, 125,  92)
)
update pokemon_form f
set base_hp = s.hp, base_atk = s.atk, base_def = s.def,
    base_spa = s.spa, base_spd = s.spd, base_spe = s.spe,
    data_version = '1.3.0', source_id = 'serebii',
    last_verified_at = '2026-12-04T00:00:00Z'
from s
where f.id = s.form_id;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)
select 'pokemon_form', f.id, 'base_stats', 'serebii', 'VERIFIED',
       'Base Stats row (HP/Atk/Def/SpA/SpD/Spe) จากหน้า Pokédex Champions',
       '2026-12-04T00:00:00Z'
from pokemon_form f
where f.base_hp is not null
on conflict (entity_kind, entity_id, field) do nothing;

-- learnset: เฉพาะ move ที่อยู่ในตาราง move ของเราและปรากฏใน extract ของหน้านั้น
insert into form_learnset (form_id, move_id, data_version, source_id, last_verified_at) values
  ('0352-01', 'ancient-power', '1.3.0', 'serebii', '2026-12-04T00:00:00Z'),
  ('0615-01', 'acid-armor',    '1.3.0', 'serebii', '2026-12-04T00:00:00Z'),
  ('0615-01', 'acrobatics',    '1.3.0', 'serebii', '2026-12-04T00:00:00Z'),
  ('0615-01', 'ancient-power', '1.3.0', 'serebii', '2026-12-04T00:00:00Z'),
  ('0638-01', 'round',         '1.3.0', 'serebii', '2026-12-04T00:00:00Z'),
  ('0945-01', 'acid-spray',    '1.3.0', 'serebii', '2026-12-04T00:00:00Z'),
  ('0945-01', 'acrobatics',    '1.3.0', 'serebii', '2026-12-04T00:00:00Z'),
  ('0973-01', 'acrobatics',    '1.3.0', 'serebii', '2026-12-04T00:00:00Z')
on conflict (form_id, move_id, data_version) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)
select 'form_learnset', l.form_id || '/' || l.move_id, 'move_id', 'serebii', 'NEEDS_VERIFICATION',
       'เห็นใน Standard Moves ของหน้า Pokédex แต่รายการถูกตัด — ยังไม่ครบทั้ง learnset',
       '2026-12-04T00:00:00Z'
from form_learnset l
on conflict (entity_kind, entity_id, field) do nothing;
