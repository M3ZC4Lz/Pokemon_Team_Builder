-- regulation_item ใน seed 002 คือ snapshot ของ listing item M-C บน Serebii (ณ 2026-12-04)
-- เดิมไม่มีการบันทึก source/วันที่ ทำให้อ่านปนกับ snapshot ของ regulation อื่นได้
-- seed นี้เติม source_id + last_verified_at + field_provenance ให้แถวของ M-C เท่านั้น
-- (ไม่สร้างแถวให้ M-D — ยังไม่มีแหล่งรายการ item ของ M-D ที่ยืนยันได้)

update regulation_item
   set source_id        = 'serebii',
       last_verified_at = '2026-12-04T00:00:00Z'
 where regulation_id = 'M-C'
   and source_id is null;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)
select 'regulation_item',
       i.regulation_id || '/' || i.item_id,
       'is_legal',
       'serebii',
       'VERIFIED',
       'อยู่ใน listing item ของ M-C บน Serebii (2026-12-04) — ยืนยันว่า "มีในรายการ" แต่หน้ารายการถูกตัดบางส่วน จึงยังไม่ยืนยันความครบถ้วน',
       '2026-12-04T00:00:00Z'
from regulation_item i
where i.regulation_id = 'M-C'
  and i.source_id = 'serebii'
on conflict (entity_kind, entity_id, field) do nothing;
