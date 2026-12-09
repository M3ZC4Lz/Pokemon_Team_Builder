-- รอบที่ 6 (สุดท้ายที่ยืนยันได้): Psych Up, Soak
-- หมายเหตุ: chilly-reception / grav-apple / last-respects / revival-blessing / shed-tail / trailblaze
-- มีหน้าใน Champions Attackdex nav แต่หน้าไม่มีตารางสถิติของ Champions (ลิงก์กลับไป attackdex-sv)
-- จึงคงสถานะ PROPOSED ไว้

with verified(move_id, note) as (values
  ('psych-up', 'move page: Normal / Other'),
  ('soak',     'move page: Water / Other')
)
update field_provenance p
set source_id = 'serebii-attackdex',
    status    = 'VERIFIED',
    notes     = v.note
from verified v
where p.entity_kind = 'move'
  and p.entity_id = v.move_id
  and p.field in ('type_id', 'category');
