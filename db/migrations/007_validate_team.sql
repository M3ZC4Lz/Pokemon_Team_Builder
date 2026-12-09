-- Step 3 — service layer: validate_team(team_id) ครอบกฎ regulation-level ที่ DB ยังบังคับไม่ได้
-- DB บังคับไปแล้ว (migration 005): move ต้องอยู่ใน form_learnset + เปลี่ยนฟอร์มแล้วหลุด learnset ไม่ได้
-- ฟังก์ชันนี้จึงไม่ตรวจ learnset ซ้ำ — ตรวจเฉพาะส่วนที่ขึ้นกับ regulation/format/availability
--
-- severity: CRITICAL = ทีมผิดกฎ, WARN = ยังตรวจไม่ได้/ทีมยังไม่ครบ
-- ทุก finding มี code คงที่ + detail jsonb (ห้าม hardcode ข้อความใน service)

create or replace function validate_team(p_team_id uuid)
returns table (
  severity     text,
  code         text,
  subject_kind text,
  subject_id   text,
  field        text,
  detail       jsonb
)
language sql
stable
as $fn$
with t as (
  select tm.regulation_id, tm.format_id from team tm where tm.id = p_team_id
),
slots as (
  select s.slot, s.form_id, s.species_dex_number, s.ability_id, s.item_id, s.mega_form_id
    from team_slot s
   where s.team_id = p_team_id
),
-- ค่าที่ทุกกฎใช้ร่วมกัน คำนวณครั้งเดียวต่อทีม
ctx as (
  select t.regulation_id,
         t.format_id,
         (select count(*) from regulation_form rf    where rf.regulation_id = t.regulation_id) as roster_rows,
         (select count(*) from regulation_move rm    where rm.regulation_id = t.regulation_id) as move_rows,
         (select count(*) from regulation_ability ra where ra.regulation_id = t.regulation_id) as ability_rows,
         (select count(*) from regulation_item ri    where ri.regulation_id = t.regulation_id) as item_rows,
         (select count(*) from slots)                                                         as slot_count,
         br.pick_count,
         br.team_size_max
    from t
    left join battle_rule br
      on br.regulation_id = t.regulation_id
     and br.format_id = t.format_id
)
select * from (

  -- ---------------------------------------------------------------- team ระดับบน
  select 'CRITICAL'::text as severity, 'TEAM_NOT_FOUND'::text as code,
         'team'::text as subject_kind, p_team_id::text as subject_id,
         null::text as field, '{}'::jsonb as detail
   where not exists (select 1 from t)

  union all
  select 'WARN', 'REGULATION_UNSET', 'team', p_team_id::text, null, '{}'::jsonb
    from ctx c where c.regulation_id is null

  union all
  select 'WARN', 'FORMAT_UNSET', 'team', p_team_id::text, null, '{}'::jsonb
    from ctx c where c.format_id is null

  union all
  select 'WARN', 'REGULATION_SNAPSHOT_MISSING', 'team', p_team_id::text, 'regulation_id',
         jsonb_build_object('regulation_id', c.regulation_id)
    from ctx c
   where c.regulation_id is not null and c.roster_rows = 0

  union all
  select 'WARN', 'ITEM_SNAPSHOT_MISSING', 'team', p_team_id::text, 'item_id',
         jsonb_build_object('regulation_id', c.regulation_id)
    from ctx c
   where c.regulation_id is not null and c.item_rows = 0

  union all
  select 'WARN', 'TEAM_SIZE_DRAFT', 'team', p_team_id::text, 'slots',
         jsonb_build_object('slots', c.slot_count, 'required', coalesce(c.team_size_max, 6))
    from ctx c
   where c.slot_count < coalesce(c.team_size_max, 6)

  -- ---------------------------------------------------------------- form (รวม 2 กฎ: ไม่อยู่ roster / ถูกห้าม)
  union all
  select 'CRITICAL',
         case when rf.form_id is null then 'FORM_NOT_IN_ROSTER' else 'FORM_NOT_ELIGIBLE' end,
         'team_slot', s.slot::text, 'form_id',
         jsonb_build_object('slot', s.slot, 'form_id', s.form_id,
                            'regulation_id', c.regulation_id)
    from slots s
    cross join ctx c
    left join regulation_form rf
      on rf.regulation_id = c.regulation_id
     and rf.form_id = s.form_id
   where c.regulation_id is not null
     and ( (rf.form_id is null and c.roster_rows > 0)
        or (rf.form_id is not null and not rf.is_eligible) )

  union all
  select 'CRITICAL', 'SLOT_SPECIES_MISMATCH', 'team_slot', s.slot::text, 'species_dex_number',
         jsonb_build_object('slot', s.slot, 'form_id', s.form_id,
                            'form_dex', f.species_dex_number,
                            'slot_dex', s.species_dex_number)
    from slots s join pokemon_form f on f.id = s.form_id
   where f.species_dex_number <> s.species_dex_number

  -- ---------------------------------------------------------------- mega (รวม 2 กฎ: ไม่อยู่ roster / ไม่อนุญาต)
  -- mega_allowed อยู่ที่แถวของ base form (ฟอร์มปกติที่ Mega ได้) ไม่ใช่แถวของ mega form
  union all
  select 'CRITICAL',
         case when mg.form_id is null then 'MEGA_FORM_NOT_IN_ROSTER' else 'MEGA_NOT_ALLOWED' end,
         'team_slot', s.slot::text, 'mega_form_id',
         jsonb_build_object('slot', s.slot, 'form_id', s.form_id,
                            'mega_form_id', s.mega_form_id,
                            'regulation_id', c.regulation_id)
    from slots s
    cross join ctx c
    left join regulation_form mg
      on mg.regulation_id = c.regulation_id
     and mg.form_id = s.mega_form_id
    left join regulation_form base
      on base.regulation_id = c.regulation_id
     and base.form_id = s.form_id
   where s.mega_form_id is not null
     and c.regulation_id is not null
     and ( (mg.form_id is null and c.roster_rows > 0)
        or not coalesce(base.mega_allowed, false) )

  union all
  select 'CRITICAL', 'MEGA_BASE_MISMATCH', 'team_slot', s.slot::text, 'mega_form_id',
         jsonb_build_object('slot', s.slot, 'form_id', s.form_id,
                            'mega_form_id', s.mega_form_id,
                            'mega_of_form_id', mf.mega_of_form_id)
    from slots s join pokemon_form mf on mf.id = s.mega_form_id
   where s.mega_form_id is not null
     and mf.mega_of_form_id is distinct from s.form_id

  -- ---------------------------------------------------------------- move (รวม 2 กฎ: ใช้ไม่ได้ / ไม่มีข้อมูล)
  union all
  select case when ma.move_id is null then 'WARN' else 'CRITICAL' end,
         case when ma.move_id is null then 'MOVE_AVAILABILITY_UNKNOWN' else 'MOVE_UNAVAILABLE' end,
         'team_slot_move', s.slot::text || '/' || m.move_slot::text, 'is_usable',
         jsonb_build_object('slot', s.slot, 'move_slot', m.move_slot, 'move_id', m.move_id)
    from team_slot_move m
    join slots s on s.slot = m.slot and m.team_id = p_team_id
    left join move_availability ma on ma.move_id = m.move_id
   where ma.is_usable is not true

  union all
  select 'CRITICAL', 'MOVE_NOT_LEGAL_IN_REGULATION', 'team_slot_move',
         s.slot::text || '/' || m.move_slot::text, 'is_legal',
         jsonb_build_object('slot', s.slot, 'move_slot', m.move_slot, 'move_id', m.move_id,
                            'regulation_id', c.regulation_id)
    from team_slot_move m
    join slots s on s.slot = m.slot and m.team_id = p_team_id
    cross join ctx c
   where c.regulation_id is not null
     and c.move_rows > 0
     and not exists (select 1 from regulation_move rm
                      where rm.regulation_id = c.regulation_id
                        and rm.move_id = m.move_id
                        and rm.is_legal)

  union all
  select 'WARN', 'SLOT_NO_MOVES', 'team_slot', s.slot::text, 'move_id',
         jsonb_build_object('slot', s.slot, 'form_id', s.form_id)
    from slots s
   where not exists (select 1 from team_slot_move m
                      where m.team_id = p_team_id and m.slot = s.slot)

  -- ---------------------------------------------------------------- ability (รวม 2 กฎ: ไม่ใช่ของฟอร์ม / ไม่ legal)
  union all
  select 'CRITICAL',
         case when fa.form_id is null then 'ABILITY_NOT_ON_FORM' else 'ABILITY_NOT_LEGAL_IN_REGULATION' end,
         'team_slot', s.slot::text, 'ability_id',
         jsonb_build_object('slot', s.slot, 'form_id', s.form_id,
                            'ability_id', s.ability_id, 'regulation_id', c.regulation_id)
    from slots s
    cross join ctx c
    left join form_ability fa
      on fa.form_id = s.form_id
     and fa.ability_id = s.ability_id
    left join regulation_ability ra
      on ra.regulation_id = c.regulation_id
     and ra.ability_id = s.ability_id
     and ra.is_legal
   where s.ability_id is not null
     and ( fa.form_id is null
        or (c.regulation_id is not null and c.ability_rows > 0 and ra.ability_id is null) )

  -- ---------------------------------------------------------------- item
  union all
  select 'CRITICAL', 'ITEM_NOT_LEGAL_IN_REGULATION', 'team_slot', s.slot::text, 'item_id',
         jsonb_build_object('slot', s.slot, 'item_id', s.item_id,
                            'regulation_id', c.regulation_id)
    from slots s
    cross join ctx c
   where s.item_id is not null
     and c.regulation_id is not null
     and c.item_rows > 0
     and not exists (select 1 from regulation_item ri
                      where ri.regulation_id = c.regulation_id
                        and ri.item_id = s.item_id
                        and ri.is_legal)

) f;
$fn$;

-- ทีมผ่านหรือไม่ (ไม่มี CRITICAL)
create or replace function is_team_ok(p_team_id uuid)
returns boolean
language sql
stable
as $$
  select not exists (
    select 1 from validate_team(p_team_id) v where v.severity = 'CRITICAL'
  );
$$;

-- ป้ายจาก sync_issue ของ entity ที่ทีมนี้ใช้จริง
-- สร้างรายการ entity จาก slot/move ด้วย lateral values แทนการเขียน union แยกทีละชนิด
create or replace function team_sync_badges(p_team_id uuid)
returns table (
  scope       text,   -- 'team' | 'slot' | 'move'
  slot        smallint,
  move_slot   smallint,
  entity_kind text,
  entity_id   text,
  field       text,
  status      text,
  detail      text
)
language sql
stable
as $$
with t as (
  select tm.regulation_id from team tm where tm.id = p_team_id
),
rel as (
  select 'slot'::text as scope, s.slot, null::smallint as move_slot,
         v.kind as entity_kind, v.id::text as entity_id
    from team_slot s
    cross join lateral (values
      ('pokemon_form', s.form_id),
      ('ability',      s.ability_id),
      ('item',         s.item_id)
    ) v(kind, id)
   where s.team_id = p_team_id and v.id is not null

  union all
  select 'slot', s.slot, null,
         v.kind, t.regulation_id || '/' || v.id
    from team_slot s, t
    cross join lateral (values
      ('regulation_ability', s.ability_id),
      ('regulation_item',    s.item_id)
    ) v(kind, id)
   where s.team_id = p_team_id and v.id is not null and t.regulation_id is not null

  union all
  select 'move', m.slot, m.move_slot, 'move', m.move_id
    from team_slot_move m
   where m.team_id = p_team_id

  union all
  select 'move', m.slot, m.move_slot, 'regulation_move', t.regulation_id || '/' || m.move_id
    from team_slot_move m, t
   where m.team_id = p_team_id and t.regulation_id is not null

  union all
  select 'move', m.slot, m.move_slot, 'move_version_data',
         mv.move_id || '@' || mv.game_version_id
    from team_slot_move m
    cross join t
    join regulation r on r.id = t.regulation_id
    join move_version_data mv on mv.move_id = m.move_id
                             and mv.game_version_id = r.game_version_id
   where m.team_id = p_team_id
)
select rel.scope, rel.slot, rel.move_slot,
       i.entity_kind, i.entity_id, i.field, i.status, i.detail
  from rel
  join sync_issue i on i.entity_kind = rel.entity_kind and i.entity_id = rel.entity_id

union all
-- training cost ผูกกับ patch (id = '<version>/<kind>') ไม่ใช่ entity ของ slot
select 'team', null, null, i.entity_kind, i.entity_id, i.field, i.status, i.detail
  from sync_issue i, t
  join regulation r on r.id = t.regulation_id
 where i.entity_kind = 'training_cost'
   and i.entity_id like r.game_version_id || '/%'

order by 1, 2 nulls first, 3 nulls first, 4, 6;
$$;
