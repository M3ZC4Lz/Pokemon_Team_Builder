-- Mega ทั้ง 4 ไม่มีรายชื่อใน "Pokémon That Learn …" ของ Serebii (ระบุเฉพาะร่างปกติ)
-- กติกา: Mega Evolution ไม่เปลี่ยน movepool → สืบทอด learnset จากร่างปกติ
-- หมายเหตุ: สถานะ VERIFIED เพราะเป็นการสืบทอดตามกติกา ไม่ได้มาจากรายชื่อผู้เรียนโดยตรง

with pairs(mega_id, base_id) as (values
  ('0380-02', '0380-01'),
  ('0381-02', '0381-01'),
  ('0485-02', '0485-01'),
  ('0978-02', '0978-01')
)
insert into form_learnset (form_id, move_id, data_version, source_id, last_verified_at)
select p.mega_id, l.move_id, l.data_version,
       'serebii-attackdex-learners', '2026-12-04T00:00:00Z'
from pairs p
join form_learnset l on l.form_id = p.base_id
on conflict (form_id, move_id, data_version) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)
select 'form_learnset', l.form_id || '/' || l.move_id, 'move_id',
       'serebii-attackdex-learners', 'VERIFIED',
       'สืบทอดจากร่างปกติ: Mega ไม่เปลี่ยน movepool (Serebii ลงผู้เรียนเฉพาะร่างปกติ)',
       '2026-12-04T00:00:00Z'
from form_learnset l
where l.form_id in ('0380-02','0381-02','0485-02','0978-02')
on conflict (entity_kind, entity_id, field) do update
  set source_id = excluded.source_id,
      status = excluded.status,
      notes = excluded.notes,
      retrieved_at = excluded.retrieved_at;
