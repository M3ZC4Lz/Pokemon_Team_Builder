-- flags รอบที่ 3 (สุดท้าย): หน้า move ยืนยัน Slicing / Sound / Punch = No

with no_flags(move_id) as (values
  ('string-shot'), ('swagger'), ('tearful-look'), ('teatime'), ('teeter-dance'),
  ('terrain-pulse'), ('u-turn'), ('volt-switch'), ('whirlwind')
)
update field_provenance p
set source_id = 'serebii-attackdex',
    status    = 'VERIFIED',
    notes     = 'หน้า move: Slicing / Sound / Punch = No'
from no_flags n
where p.entity_kind = 'move'
  and p.entity_id = n.move_id
  and p.field = 'flags';

update move set flags = '{}'
where id in ('string-shot','swagger','tearful-look','teatime','teeter-dance',
             'terrain-pulse','u-turn','volt-switch','whirlwind');
