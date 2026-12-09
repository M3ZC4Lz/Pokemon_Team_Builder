-- flags รอบที่ 1: หน้า move รายตัวยืนยัน Slicing / Sound / Punch = No

with no_flags(move_id) as (values
  ('accelerock'), ('acid-armor'), ('acid-spray'), ('acrobatics'),
  ('ancient-power'), ('beak-blast'), ('beat-up'), ('breaking-swipe'),
  ('circle-throw'), ('draco-meteor'), ('flip-turn'), ('freeze-dry')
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
where id in ('accelerock','acid-armor','acid-spray','acrobatics','ancient-power',
             'beak-blast','beat-up','breaking-swipe','circle-throw','draco-meteor',
             'flip-turn','freeze-dry');
