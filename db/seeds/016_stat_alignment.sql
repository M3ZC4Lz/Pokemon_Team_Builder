-- Stat Alignment = nature ใน Champions: 21 แบบ (ตัด neutral nature แบบเก่าออก เหลือ Serious เดียว)
-- แหล่ง: pokechamps.com + thegamer.com (ตรงกันทั้ง 21 แถว)

insert into source (id, name, url, license, priority, terms_ok, notes) values
  ('pokechamps', 'PokéChamps — Stat Alignment Guide',
   'https://pokechamps.com/pokemon-champions-stat-alignment-guide', null, 2, false,
   'ตาราง Stat Alignment 21 แบบ'),
  ('thegamer', 'TheGamer — Stat Alignment guide',
   'https://www.thegamer.com/pokemon-champions-complete-guide-to-stat-alignment', null, 2, false,
   'ตาราง Stat Alignment 21 แบบ (ใช้ยืนยันไขว้)')
on conflict (id) do nothing;

insert into stat_alignment (id, name_en, name_th, increased_stat, decreased_stat, status, source_id) values
  ('lonely',  'Lonely',  null, 'atk', 'def', 'VERIFIED', 'pokechamps'),
  ('adamant', 'Adamant', null, 'atk', 'spa', 'VERIFIED', 'pokechamps'),
  ('naughty', 'Naughty', null, 'atk', 'spd', 'VERIFIED', 'pokechamps'),
  ('brave',   'Brave',   null, 'atk', 'spe', 'VERIFIED', 'pokechamps'),
  ('bold',    'Bold',    null, 'def', 'atk', 'VERIFIED', 'pokechamps'),
  ('impish',  'Impish',  null, 'def', 'spa', 'VERIFIED', 'pokechamps'),
  ('lax',     'Lax',     null, 'def', 'spd', 'VERIFIED', 'pokechamps'),
  ('relaxed', 'Relaxed', null, 'def', 'spe', 'VERIFIED', 'pokechamps'),
  ('modest',  'Modest',  null, 'spa', 'atk', 'VERIFIED', 'pokechamps'),
  ('mild',    'Mild',    null, 'spa', 'def', 'VERIFIED', 'pokechamps'),
  ('rash',    'Rash',    null, 'spa', 'spd', 'VERIFIED', 'pokechamps'),
  ('quiet',   'Quiet',   null, 'spa', 'spe', 'VERIFIED', 'pokechamps'),
  ('calm',    'Calm',    null, 'spd', 'atk', 'VERIFIED', 'pokechamps'),
  ('gentle',  'Gentle',  null, 'spd', 'def', 'VERIFIED', 'pokechamps'),
  ('careful', 'Careful', null, 'spd', 'spa', 'VERIFIED', 'pokechamps'),
  ('sassy',   'Sassy',   null, 'spd', 'spe', 'VERIFIED', 'pokechamps'),
  ('timid',   'Timid',   null, 'spe', 'atk', 'VERIFIED', 'pokechamps'),
  ('hasty',   'Hasty',   null, 'spe', 'def', 'VERIFIED', 'pokechamps'),
  ('jolly',   'Jolly',   null, 'spe', 'spa', 'VERIFIED', 'pokechamps'),
  ('naive',   'Naive',   null, 'spe', 'spd', 'VERIFIED', 'pokechamps'),
  ('serious', 'Serious', null, null,  null,  'VERIFIED', 'pokechamps')
on conflict (id) do nothing;

-- VP ที่ใช้เปลี่ยน alignment: 200 (pokemon-france อ้าง Serebii) vs 500 (champsdex) → ยังขัดกัน
update training_cost
set status = 'NEEDS_VERIFICATION',
    source_id = 'serebii',
    last_verified_at = '2026-12-04T00:00:00Z'
where kind = 'STAT_ALIGNMENT' and game_version_id = '1.3.0';
