-- รอบที่ 5: หน้า move รายตัว

with verified(move_id, note) as (values
  ('u-turn',          'move page: Bug / Physical'),
  ('growth',          'move page: Grass / Other'),
  ('guillotine',      'move page: Normal / Physical'),
  ('horn-drill',      'move page: Normal / Physical'),
  ('iron-defense',    'move page: Steel / Other'),
  ('low-sweep',       'move page: Fighting / Physical'),
  ('meteor-assault',  'move page: Fighting / Physical'),
  ('nasty-plot',      'move page: Dark / Other'),
  ('power-swap',      'move page: Psychic / Other')
)
update field_provenance p
set source_id = 'serebii-attackdex',
    status    = 'VERIFIED',
    notes     = v.note
from verified v
where p.entity_kind = 'move'
  and p.entity_id = v.move_id
  and p.field in ('type_id', 'category');

-- แก้ข้อมูลที่ผิด: Serebii ระบุ Growth เป็นธาตุ Grass
update move set type_id = 'grass' where id = 'growth' and type_id <> 'grass';
