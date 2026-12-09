-- รอบที่ 4: หน้า move รายตัว (Freeze-Dry ใช้ slug 'freeze-dry.shtml')

with verified(move_id, note) as (values
  ('flip-turn',     'move page: Water / Physical'),
  ('teeter-dance',  'move page: Normal / Other'),
  ('whirlwind',     'move page: Normal / Other'),
  ('freeze-dry',    'move page: Ice / Special (slug freeze-dry.shtml)')
)
update field_provenance p
set source_id = 'serebii-attackdex',
    status    = 'VERIFIED',
    notes     = v.note
from verified v
where p.entity_kind = 'move'
  and p.entity_id = v.move_id
  and p.field in ('type_id', 'category');

update field_provenance
set source_id = 'serebii',
    status    = 'VERIFIED',
    notes     = 'หน้า move: Speed Priority -6'
where entity_kind = 'move_version_data'
  and entity_id = 'whirlwind@1.3.0'
  and field = 'priority';

update move_version_data set priority = -6
where move_id = 'whirlwind' and game_version_id = '1.3.0';
