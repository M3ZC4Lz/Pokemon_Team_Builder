-- Step 3 — ทีมที่ "บันทึกเป็นทีมแข่ง" ต้องผ่าน validate_team ก่อน (service layer บังคับ)
-- DB เก็บธงไว้เพื่อให้ query รู้ว่าทีมนี้เคยผ่านการตรวจครบ 6 ช่องและไม่มี CRITICAL

alter table team add column if not exists is_competition boolean not null default false;

create index if not exists team_competition_idx on team (is_competition) where is_competition;
