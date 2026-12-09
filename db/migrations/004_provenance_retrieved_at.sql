-- เพิ่ม retrieved_at ให้ field_provenance (Plan.txt บังคับให้ทุก provenance record มีวันที่ดึงข้อมูล)
-- backfill row เดิมด้วยวันที่เก็บข้อมูลรอบนี้ (2026-12-04) แล้วค่อยบังคับ not null + default

alter table field_provenance add column if not exists retrieved_at timestamptz;

update field_provenance
set retrieved_at = '2026-12-04T00:00:00Z'
where retrieved_at is null;

alter table field_provenance alter column retrieved_at set not null;
alter table field_provenance alter column retrieved_at set default now();

create index if not exists field_provenance_retrieved_idx
  on field_provenance (retrieved_at);
