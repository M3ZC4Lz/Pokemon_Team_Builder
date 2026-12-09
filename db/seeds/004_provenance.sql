-- Provenance ของ item/move ที่ seed ไว้
-- serebii           = ค่าที่อ่านได้จากหน้า Serebii (Items / Useable Moves / Updated Attacks)
-- author-knowledge  = ค่าที่เราเติมเอง (ไม่มีในหน้าที่ดึงมา)

insert into source (id, name, url, license, priority, terms_ok, notes) values
  ('author-knowledge', 'ผู้พัฒนาโปรเจกต์ (เติมเอง)', null, null, 3, true,
   'ค่าที่ไม่ได้มาจากแหล่งข้อมูล — ต้องตรวจก่อนใช้เป็นข้อเท็จจริง')
on conflict (id) do nothing;

-- ---------------------------------------------------------------- item

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes)
select 'item', i.id, f.field, 'serebii', 'VERIFIED', f.note
from item i
cross join (values
  ('name_en',     'ชื่ออังกฤษจาก Serebii Items'),
  ('acquisition', 'Beginning / Shop จาก Serebii Items'),
  ('vp_price',    'ราคา Shop จาก Serebii Items (null = ไม่มีราคา/ไม่ระบุ)'),
  ('is_held',     'อยู่ในหมวด held items ของ Serebii'),
  ('effect',      'สรุปภาษาไทยจากข้อความ Serebii (paraphrase)')
) as f(field, note)
on conflict (entity_kind, entity_id, field) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes)
select 'item', i.id, 'category', 'author-knowledge', 'PROPOSED',
       'การจัดกลุ่มที่เราใช้ในแอป ไม่ได้มาจาก Serebii'
from item i
on conflict (entity_kind, entity_id, field) do nothing;

-- ---------------------------------------------------------------- move

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes)
select 'move', m.id, 'name_en', 'serebii', 'VERIFIED', 'ชื่อจากรายการ Useable Moves'
from move m
on conflict (entity_kind, entity_id, field) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes)
select 'move', m.id, f.field, 'author-knowledge', 'PROPOSED', f.note
from move m
cross join (values
  ('type_id',  'หน้ารายการที่ดึงมาไม่มีคอลัมน์ type — เติมจากข้อมูลมาตรฐานของ move'),
  ('category', 'หน้ารายการที่ดึงมาไม่มีคอลัมน์ category — เติมเอง'),
  ('flags',    'ค่า slicing / sound / punching เติมเองจาก patch notes + ความรู้มาตรฐาน')
) as f(field, note)
on conflict (entity_kind, entity_id, field) do nothing;

-- ---------------------------------------------------------------- move_version_data

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes)
select 'move_version_data', v.move_id || '@' || v.game_version_id, f.field, 'serebii', 'VERIFIED', f.note
from move_version_data v
cross join (values
  ('power',            'Base power จาก Useable Moves / Updated Attacks'),
  ('accuracy',         'Accuracy จาก Useable Moves / Updated Attacks'),
  ('pp',               'PP จาก Useable Moves / Updated Attacks'),
  ('secondary_chance', 'Effect chance จาก Updated Attacks'),
  ('effect',           'สรุปภาษาไทยจากข้อความ Serebii (paraphrase)')
) as f(field, note)
where case f.field
        when 'power' then v.power is not null
        when 'accuracy' then v.accuracy is not null
        when 'pp' then v.pp is not null
        when 'secondary_chance' then v.secondary_chance is not null
        else v.effect is not null and v.effect <> ''
      end
on conflict (entity_kind, entity_id, field) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes)
select 'move_version_data', v.move_id || '@' || v.game_version_id, 'priority',
       'author-knowledge', 'PROPOSED', 'priority เติมเอง — Serebii summary ไม่ได้แสดงคอลัมน์นี้'
from move_version_data v
on conflict (entity_kind, entity_id, field) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes)
select 'move_version_data', v.move_id || '@' || v.game_version_id, 'crit_stage',
       case when v.move_id in ('crabhammer','slash') then 'serebii' else 'author-knowledge' end,
       (case when v.move_id in ('crabhammer','slash') then 'VERIFIED' else 'PROPOSED' end)::verification_status,
       case when v.move_id in ('crabhammer','slash')
            then 'Critical-Hit Ratio boost ระบุใน Serebii Updated Attacks'
            else 'ค่าเริ่มต้น 0 — ไม่ได้ยืนยันจากแหล่ง' end
from move_version_data v
on conflict (entity_kind, entity_id, field) do nothing;
