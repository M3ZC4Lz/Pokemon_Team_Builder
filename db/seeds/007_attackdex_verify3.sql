-- รอบที่ 3: type/category จากหน้า move รายตัว + flags ที่ยืนยันว่า "ไม่มี flag"

with verified(move_id, note) as (values
  ('baton-pass',       'move page: Normal / Other'),
  ('charm',            'move page: Fairy / Other'),
  ('corrosive-gas',    'move page: Poison / Other'),
  ('crabhammer',       'move page: Water / Physical'),
  ('dragon-darts',     'move page: Dragon / Physical'),
  ('dragon-tail',      'move page: Dragon / Physical'),
  ('fairy-lock',       'move page: Fairy / Other'),
  ('fire-lash',        'move page: Fire / Physical'),
  ('first-impression', 'move page: Bug / Physical'),
  ('parting-shot',     'move page: Dark / Other'),
  ('string-shot',      'move page: Bug / Other'),
  ('swagger',          'move page: Normal / Other'),
  ('teatime',          'move page: Normal / Other')
)
update field_provenance p
set source_id = 'serebii-attackdex',
    status    = 'VERIFIED',
    notes     = v.note
from verified v
where p.entity_kind = 'move'
  and p.entity_id = v.move_id
  and p.field in ('type_id', 'category');

-- flags: หน้า move ยืนยันว่า Slicing / Sound / Punch = No ทุกตัวในรายการนี้
with no_flags(move_id) as (values
  ('baton-pass'), ('charm'), ('corrosive-gas'), ('crabhammer'), ('dragon-darts'),
  ('dragon-tail'), ('fairy-lock'), ('fire-lash'), ('first-impression'),
  ('grav-apple'), ('growth'), ('guillotine'), ('horn-drill'), ('iron-defense'),
  ('low-sweep'), ('meteor-assault'), ('nasty-plot'), ('power-swap'), ('psych-up'), ('soak')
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
where id in ('baton-pass','charm','corrosive-gas','crabhammer','dragon-darts',
             'dragon-tail','fairy-lock','fire-lash','first-impression','grav-apple',
             'growth','guillotine','horn-drill','iron-defense','low-sweep',
             'meteor-assault','nasty-plot','power-swap','psych-up','soak');
