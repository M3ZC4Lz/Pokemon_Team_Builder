-- ยืนยัน type/category จากหน้า Physical / Special / Other (รอบที่ 2)

with verified(move_id, note) as (values
  ('beak-blast',       'Physical list: Beak Blast - FLYING'),
  ('beat-up',          'Physical list: Beat Up - DARK'),
  ('breaking-swipe',   'Physical list: Breaking Swipe - DRAGON'),
  ('circle-throw',     'Physical list: Circle Throw - FIGHTING'),
  ('acid-spray',       'Special list: Acid Spray - POISON'),
  ('ancient-power',    'Special list: Ancient Power - ROCK'),
  ('draco-meteor',     'Special list: Draco Meteor - DRAGON'),
  ('infernal-parade',  'Special list: Infernal Parade - GHOST'),
  ('round',            'Special list: Round - NORMAL'),
  ('volt-switch',      'Special list: Volt Switch - ELECTRIC'),
  ('tearful-look',     'Other list: Tearful Look - NORMAL')
)
update field_provenance p
set source_id = 'serebii-attackdex',
    status    = 'VERIFIED',
    notes     = v.note
from verified v
where p.entity_kind = 'move'
  and p.entity_id = v.move_id
  and p.field in ('type_id', 'category');
