-- Items ที่ยืนยันจาก Serebii Items (Regulation M-C listing, ณ 2026-12-04)
-- ราคา = Frontier Shop VP; Beginning = ของแจกตอนเริ่ม
-- หมายเหตุ: listing ถูกตัดบางส่วน และยังไม่แสดง item ใหม่ของ M-D

insert into item (id, name_en, category, effect, acquisition, vp_price, source_id) values
  ('air-balloon','Air Balloon','utility','ลอยอยู่บนอากาศ ไม่โดน Ground-type; แตกเมื่อถูกโจมตี','SHOP',1000,'serebii'),
  ('big-root','Big Root','healing','HP-stealing move ฟื้น HP ให้ผู้ถือมากขึ้น','SHOP',700,'serebii'),
  ('binding-band','Binding Band','offensive','binding move แรงขึ้น','SHOP',700,'serebii'),
  ('black-belt','Black Belt','type_booster','Fighting-type move +20%','SHOP',700,'serebii'),
  ('black-glasses','Black Glasses','type_booster','Dark-type move +20%','SHOP',700,'serebii'),
  ('bright-powder','Bright Powder','defensive','ลด accuracy ของฝ่ายตรงข้าม','BEGINNING',null,'serebii'),
  ('charcoal','Charcoal','type_booster','Fire-type move +20%','SHOP',700,'serebii'),
  ('choice-scarf','Choice Scarf','offensive','Speed สูงขึ้น แต่ใช้ได้เพียง move เดียว','BEGINNING',null,'serebii'),
  ('damp-rock','Damp Rock','weather','Rain นานขึ้น','SHOP',700,'serebii'),
  ('dragon-fang','Dragon Fang','type_booster','Dragon-type move +20%','SHOP',700,'serebii'),
  ('electric-seed','Electric Seed','seed','Electric Terrain → Defense +1','SHOP',700,'serebii'),
  ('expert-belt','Expert Belt','offensive','move ที่ super effective แรงขึ้น','SHOP',1000,'serebii'),
  ('fairy-feather','Fairy Feather','type_booster','Fairy-type move +20%','SHOP',700,'serebii'),
  ('focus-band','Focus Band','defensive','อาจรอดตายเหลือ 1 HP','BEGINNING',null,'serebii'),
  ('focus-sash','Focus Sash','defensive','HP เต็มแล้วโดน KO → รอด 1 HP (ครั้งเดียว)','BEGINNING',null,'serebii'),
  ('grassy-seed','Grassy Seed','seed','Grassy Terrain → Defense +1','SHOP',700,'serebii'),
  ('hard-stone','Hard Stone','type_booster','Rock-type move +20%','SHOP',700,'serebii'),
  ('iron-ball','Iron Ball','utility','ลด Speed และทำให้โดน Ground-type ได้','SHOP',1000,'serebii'),
  ('kings-rock','King''s Rock','offensive','อาจทำให้ flinch เมื่อโจมตีสำเร็จ','BEGINNING',null,'serebii'),
  ('leek','Leek','crit','เพิ่ม critical-hit ratio (Farfetch''d / Sirfetch''d)','SHOP',700,'serebii'),
  ('leftovers','Leftovers','healing','ฟื้น HP เล็กน้อยทุกเทิร์น','BEGINNING',null,'serebii'),
  ('life-orb','Life Orb','offensive','move แรงขึ้น แต่เสีย HP เมื่อโจมตี','SHOP',1000,'serebii'),
  ('light-ball','Light Ball','type_booster','Pikachu: Attack และ Sp. Atk ×2','SHOP',1000,'serebii'),
  ('light-clay','Light Clay','defensive','Reflect / Light Screen นานขึ้น','SHOP',1000,'serebii'),
  ('magnet','Magnet','type_booster','Electric-type move +20%','SHOP',700,'serebii'),
  ('mental-herb','Mental Herb','utility','ลบ move-binding effect ครั้งเดียว','SHOP',1000,'serebii'),
  ('metal-coat','Metal Coat','type_booster','Steel-type move +20%','SHOP',700,'serebii'),
  ('metronome','Metronome','offensive','move ที่ใช้ซ้ำติดกันแรงขึ้น','SHOP',700,'serebii'),
  ('miracle-seed','Miracle Seed','type_booster','Grass-type move +20%','SHOP',700,'serebii'),
  ('misty-seed','Misty Seed','seed','Misty Terrain → Sp. Def +1','SHOP',700,'serebii'),
  ('muscle-band','Muscle Band','offensive','physical move +10%','SHOP',700,'serebii'),
  ('mystic-water','Mystic Water','type_booster','Water-type move +20%','SHOP',700,'serebii'),
  ('never-melt-ice','Never-Melt Ice','type_booster','Ice-type move +20%','SHOP',700,'serebii'),
  ('normal-gem','Normal Gem','offensive','Normal-type move +30% ครั้งเดียว','SHOP',1000,'serebii'),
  ('poison-barb','Poison Barb','type_booster','Poison-type move +20%','SHOP',700,'serebii'),
  ('psychic-seed','Psychic Seed','seed','Psychic Terrain → Sp. Def +1','SHOP',700,'serebii'),
  ('quick-claw','Quick Claw','utility','อาจได้จังหวะก่อน','BEGINNING',null,'serebii'),
  ('red-card','Red Card','defensive','ถูกโจมตี → ทำให้ผู้โจมตีสลับออก','SHOP',1000,'serebii'),
  ('rocky-helmet','Rocky Helmet','defensive','ตอบโต้ผู้ที่สัมผัสตัว','SHOP',1000,'serebii'),
  ('scope-lens','Scope Lens','crit','เพิ่ม critical-hit ratio','SHOP',1000,'serebii'),
  ('sharp-beak','Sharp Beak','type_booster','Flying-type move +20%','SHOP',700,'serebii'),
  ('shell-bell','Shell Bell','healing','ฟื้น HP ตามดาเมจที่ทำได้','SHOP',700,'serebii'),
  ('silver-powder','Silver Powder','type_booster','Bug-type move +20%','SHOP',700,'serebii'),
  ('smooth-rock','Smooth Rock','weather','Sandstorm นานขึ้น','SHOP',700,'serebii'),
  ('soft-sand','Soft Sand','type_booster','Ground-type move +20%','SHOP',700,'serebii'),
  ('terrain-extender','Terrain Extender','terrain','terrain จาก move/Ability นานขึ้น','SHOP',700,'serebii'),
  ('twisted-spoon','Twisted Spoon','type_booster','Psychic-type move +20%','SHOP',700,'serebii'),
  ('white-herb','White Herb','utility','คืน stat ที่ถูกลด ครั้งเดียว','BEGINNING',null,'serebii')
on conflict (id) do nothing;

-- รายการเหล่านี้เป็นของ M-C (หน้ารายการยังไม่รวม item ใหม่ของ M-D)
insert into regulation_item (regulation_id, item_id, is_legal)
select 'M-C', id, true from item
on conflict (regulation_id, item_id) do nothing;
