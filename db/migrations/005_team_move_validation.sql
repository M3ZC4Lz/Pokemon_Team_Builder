-- Step 2 (ต่อ) — บังคับกฎที่ DDL ธรรมดาจับไม่ได้ และแยก snapshot ของ regulation_item
--
-- 1) team_slot_move.move_id ต้องอยู่ใน form_learnset ของฟอร์มใน slot นั้นจริง
--    DDL ปกติทำไม่ได้เพราะ team_slot_move ไม่มี form_id (ต้อง join team_slot)
--    → helper function + BEFORE trigger (ทั้งตอนใส่ move และตอนเปลี่ยน form)
-- 2) regulation_item เดิมไม่มี source/วันที่ ทำให้ item ของ M-C ถูกอ่านเหมือนเป็น
--    snapshot ของ regulation ปัจจุบัน (M-D) → เพิ่มคอลัมน์ + view ที่บังคับให้อ่านต่อ regulation

-- ------------------------------------------------------- regulation_item scope

alter table regulation_item add column if not exists source_id text references source(id);
alter table regulation_item add column if not exists last_verified_at timestamptz;

create index if not exists regulation_item_item_idx on regulation_item (item_id);

-- ------------------------------------------------------- learnset helper

-- move ใช้ได้กับฟอร์มนี้หรือไม่ (ยังไม่ถูกถอดใน patch ใด ๆ)
create or replace function move_in_form_learnset(p_form_id text, p_move_id text)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
      from form_learnset l
     where l.form_id = p_form_id
       and l.move_id = p_move_id
       and l.removed_in is null
  );
$$;

-- ------------------------------------------------------- enforcement: insert/update move

create or replace function trg_team_slot_move_learnset() returns trigger
language plpgsql
as $$
declare
  v_form_id text;
begin
  select ts.form_id into v_form_id
    from team_slot ts
   where ts.team_id = new.team_id
     and ts.slot    = new.slot;

  -- ถ้ายังไม่มี team_slot แถวนี้ ปล่อยให้ FK จัดการ error เอง
  if v_form_id is null then
    return new;
  end if;

  if not move_in_form_learnset(v_form_id, new.move_id) then
    raise exception
      'move "%" ไม่อยู่ใน form_learnset ของฟอร์ม "%" (team %, slot %, move_slot %)',
      new.move_id, v_form_id, new.team_id, new.slot, new.move_slot
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists team_slot_move_learnset_check on team_slot_move;
create trigger team_slot_move_learnset_check
  before insert or update of team_id, slot, move_id on team_slot_move
  for each row execute function trg_team_slot_move_learnset();

-- ------------------------------------------------------- enforcement: เปลี่ยนฟอร์ม

-- เปลี่ยน form_id ของ slot แล้ว move เดิมอาจหลุด learnset → ต้องกันที่ team_slot
create or replace function trg_team_slot_form_learnset() returns trigger
language plpgsql
as $$
declare
  v_move_id text;
begin
  if new.form_id is distinct from old.form_id then
    select m.move_id into v_move_id
      from team_slot_move m
     where m.team_id = new.team_id
       and m.slot    = new.slot
       and not move_in_form_learnset(new.form_id, m.move_id)
     limit 1;

    if v_move_id is not null then
      raise exception
        'เปลี่ยนฟอร์มเป็น "%" ไม่ได้: move "%" ไม่อยู่ใน form_learnset (team %, slot %)',
        new.form_id, v_move_id, new.team_id, new.slot
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists team_slot_form_learnset_check on team_slot;
create trigger team_slot_form_learnset_check
  before update of form_id on team_slot
  for each row execute function trg_team_slot_form_learnset();

-- ------------------------------------------------------- validation views

-- ตรวจได้ทุก slot โดยไม่ต้อง insert: in_form_learnset = false คือรายการที่ผิด
create view v_team_slot_move_validation as
select m.team_id,
       m.slot,
       ts.form_id,
       m.move_slot,
       m.move_id,
       mv.name_en                                      as move_name_en,
       move_in_form_learnset(ts.form_id, m.move_id)     as in_form_learnset
from team_slot_move m
join team_slot ts on ts.team_id = m.team_id and ts.slot = m.slot
left join move mv on mv.id = m.move_id;

create view v_team_slot_move_violation as
select *
from v_team_slot_move_validation
where not in_form_learnset;

-- snapshot coverage ต่อ regulation: item_rows = 0 แปลว่า "ยังไม่มี snapshot ของ item"
-- ไม่ใช่ "ไม่มี item ที่ legal" — ห้ามอ่านข้าม regulation
create view v_regulation_snapshot_coverage as
select r.id as regulation_id,
       (select count(*) from regulation_form f    where f.regulation_id  = r.id) as form_rows,
       (select count(*) from regulation_move mv   where mv.regulation_id = r.id) as move_rows,
       (select count(*) from regulation_ability a where a.regulation_id  = r.id) as ability_rows,
       (select count(*) from regulation_item i    where i.regulation_id  = r.id) as item_rows,
       (select string_agg(distinct i.source_id, ',') from regulation_item i
         where i.regulation_id = r.id)                                             as item_source_ids,
       (select min(i.last_verified_at) from regulation_item i
         where i.regulation_id = r.id)                                             as item_verified_at
from regulation r;

-- ทางเดียวที่ควรอ่าน item legality: ระบุ regulation เสมอ (ผลลัพธ์ผูกกับ snapshot ของ regulation นั้น)
create view v_regulation_item_legal as
select i.regulation_id,
       i.item_id,
       it.name_en,
       i.is_legal,
       i.source_id,
       i.last_verified_at
from regulation_item i
join item it on it.id = i.item_id;
