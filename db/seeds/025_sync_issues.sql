-- Step 2 ข้อ 9: เปิด sync_issue สำหรับทุก record ที่ status <> VERIFIED
-- แหล่งที่มาของ issue:
--   1) field_provenance ที่ status = PROPOSED / NEEDS_VERIFICATION (549 row)
--   2) ตารางที่มีคอลัมน์ status ของตัวเอง (training_cost 4 row)
-- ไม่มี sync_run จริงในรอบนี้ (ข้อมูลมาจาก seed) จึงปล่อย sync_run_id เป็น null

insert into sync_issue (entity_kind, entity_id, field, detail, status)
select p.entity_kind,
       p.entity_id,
       p.field,
       case p.status
         when 'PROPOSED' then
           'ค่าที่ไม่ได้ยืนยันจากแหล่ง: source=' || p.source_id
           || coalesce(' — ' || p.notes, '')
         else
           'ยังไม่ยืนยัน: source=' || p.source_id
           || coalesce(' — ' || p.notes, '')
       end,
       p.status
from field_provenance p
where p.status <> 'VERIFIED'
  and not exists (
    select 1
      from sync_issue s
     where s.entity_kind  = p.entity_kind
       and s.entity_id is not distinct from p.entity_id
       and s.field     is not distinct from p.field
  );

insert into sync_issue (entity_kind, entity_id, field, detail, status)
select 'training_cost',
       tc.game_version_id || '/' || tc.kind,
       'vp_cost',
       'vp_cost ยังไม่ยืนยัน — แหล่งขัดกัน (200 ตาม pokemon-france/Serebii vs 500 ตาม champsdex)',
       tc.status
from training_cost tc
where tc.status <> 'VERIFIED'
  and not exists (
    select 1
      from sync_issue s
     where s.entity_kind = 'training_cost'
       and s.entity_id = tc.game_version_id || '/' || tc.kind
       and s.field     = 'vp_cost'
  );
