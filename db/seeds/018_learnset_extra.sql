-- learnset เพิ่มเติมจากรายการ Standard Moves ที่อ่านได้ครบขึ้น (ยังไม่ครบทั้งหน้า)

insert into form_learnset (form_id, move_id, data_version, source_id, last_verified_at) values
  ('0326-01', 'low-sweep',  '1.3.0', 'serebii', '2026-12-04T00:00:00Z'),
  ('0326-01', 'whirlwind',  '1.3.0', 'serebii', '2026-12-04T00:00:00Z'),
  ('0973-01', 'u-turn',     '1.3.0', 'serebii', '2026-12-04T00:00:00Z')
on conflict (form_id, move_id, data_version) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)
select 'form_learnset', l.form_id || '/' || l.move_id, 'move_id', 'serebii', 'NEEDS_VERIFICATION',
       'เห็นใน Standard Moves ของหน้า Pokédex แต่รายการถูกตัด — ยังไม่ครบทั้ง learnset',
       '2026-12-04T00:00:00Z'
from form_learnset l
on conflict (entity_kind, entity_id, field) do nothing;
