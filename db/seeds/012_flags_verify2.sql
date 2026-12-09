-- flags รอบที่ 2

with no_flags(move_id) as (values
  ('healing-wish'), ('infernal-parade'), ('rock-blast'), ('rock-slide'),
  ('sheer-cold'), ('struggle')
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
where id in ('healing-wish','infernal-parade','rock-blast','rock-slide','sheer-cold','struggle');

-- Sound-based ที่ยืนยันจากหน้า move (Parting Shot ไม่เคยมีใน seed เดิม)
with sound_flags(move_id, note) as (values
  ('parting-shot', 'หน้า move: Sound-Type = Yes'),
  ('round',        'หน้า move: Sound-Type = Yes')
)
update field_provenance p
set source_id = 'serebii-attackdex',
    status    = 'VERIFIED',
    notes     = s.note
from sound_flags s
where p.entity_kind = 'move'
  and p.entity_id = s.move_id
  and p.field = 'flags';

update move set flags = '{"sound"}' where id in ('parting-shot','round');
update move_version_data set flags = '{"sound"}'
where move_id in ('parting-shot','round') and game_version_id = '1.3.0';
