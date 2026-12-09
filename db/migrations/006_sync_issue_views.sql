-- Step 2 ข้อ 9 — view สำหรับแสดงป้าย "ข้อมูลยังไม่ยืนยัน" จาก sync_issue
-- sync_issue ถูกเติมจาก field_provenance (status <> VERIFIED) และ training_cost ใน seed 025

create view v_open_issue_summary as
select entity_kind,
       status,
       count(*) as issues
from sync_issue
where status <> 'VERIFIED'
group by entity_kind, status;

-- รายการที่ยังเปิดอยู่ พร้อมข้อความให้ UI/AI แสดง
create view v_open_issue as
select entity_kind,
       entity_id,
       field,
       status,
       detail,
       created_at
from sync_issue
where status <> 'VERIFIED';
