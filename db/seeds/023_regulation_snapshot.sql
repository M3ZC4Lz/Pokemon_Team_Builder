-- snapshot regulation ที่ใช้ได้ (Step 2 ข้อ 6) — regulation_form มีเฉพาะ M-D
-- ไม่มีแหล่งใดให้รายการ "move/ability ที่ใช้ได้ต่อ regulation" โดยตรง
-- จึง derive จากข้อมูลที่ยืนยันแล้ว: move/ability ใช้ได้ใน regulation
--   ถ้ามีฟอร์มที่ eligible อย่างน้อย 1 ฟอร์มเรียน move นั้น / ใช้ ability นั้นได้
-- ค่าที่ได้มีสถานะ PROPOSED (ไม่ใช่ VERIFIED) — ต้องเปลี่ยนเมื่อได้รายการทางการ

insert into source (id, name, url, license, priority, terms_ok, notes) values
  ('derived-regulation-snapshot', 'Derived — regulation snapshot rule', null, null, 2, true,
   'derive: eligible move/ability = union ของ regulation_form × form_learnset / form_ability ที่ยืนยันแล้ว')
on conflict (id) do nothing;

insert into regulation_move (regulation_id, move_id, is_legal)
select distinct rf.regulation_id, l.move_id, true
from regulation_form rf
join form_learnset l on l.form_id = rf.form_id
on conflict (regulation_id, move_id) do nothing;

insert into regulation_ability (regulation_id, ability_id, is_legal)
select distinct rf.regulation_id, fa.ability_id, true
from regulation_form rf
join form_ability fa on fa.form_id = rf.form_id
on conflict (regulation_id, ability_id) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)
select 'regulation_move', regulation_id || '/' || move_id, 'is_legal',
       'derived-regulation-snapshot', 'PROPOSED',
       'derive จาก regulation_form × form_learnset (ยังไม่มีรายการ move ต่อ regulation จากแหล่งโดยตรง)',
       '2026-12-04T00:00:00Z'
from regulation_move
on conflict (entity_kind, entity_id, field) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)
select 'regulation_ability', regulation_id || '/' || ability_id, 'is_legal',
       'derived-regulation-snapshot', 'PROPOSED',
       'derive จาก regulation_form × form_ability (ยังไม่มีรายการ ability ต่อ regulation จากแหล่งโดยตรง)',
       '2026-12-04T00:00:00Z'
from regulation_ability
on conflict (entity_kind, entity_id, field) do nothing;
