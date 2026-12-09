# STEP 1 — RESEARCH: Moves, Items & Abilities (Pokémon Champions)

**ตรวจเมื่อ:** 2026-12-04 · **เกมเวอร์ชัน:** 1.3.0 · **Regulation:** M-D
**Sources หลัก:** Serebii (Useable Moves / Items / Updated Attacks / New Abilities / Training), Bulbapedia (move availability, changes from SV, stat points), official patch notes (2026-11-18 / 2026-12-02)
**Application code:** ไม่มี (Step 1 — research only)

เอกสารที่เกี่ยวข้อง: [`01-formats-and-regulations.md`](01-formats-and-regulations.md), [`02-conflict-resolution.md`](02-conflict-resolution.md) · schema: [`../design/01-schema.md`](../design/01-schema.md)

---

## 1. โครงสร้างข้อมูลที่ใช้ได้จริง (ข้อสรุปหลัก)

| # | ข้อสรุป | Tag | หลักฐาน |
|---|---|---|---|
| 1.1 | **ไม่มี API/หน้ารวมที่สมบูรณ์** — Serebii มีหน้า summary แต่ถูกตัดรายการ (ตัวอักษร A–W ไม่ครบทุกตัว) และไม่มีตัวเลขรวม | `[VERIFIED]` | Serebii `moves.shtml`, `items.shtml` (อ่านแล้วได้ ≥48 items และ moves ตั้งแต่ A) |
| 1.2 | **หน้าที่เป็น authority ต่อรายการคือหน้ารายตัว**: `serebii.net/attackdex-champions/{slug}.shtml` และ `serebii.net/itemdex/{slug}.shtml` | `[VERIFIED]` | ลิงก์ทุกแถวในหน้า summary ชี้ไปหน้านี้ |
| 1.3 | **การนำเข้าต้องทำทีละ entity** (per-move / per-item / per-ability) แล้วเก็บ summary เป็น derived view | `[PROPOSED]` | — (ผลจาก 1.1/1.2) |
| 1.4 | Bulbapedia มีหน้า **"List of moves by availability in Pokémon Champions"** ครบทุก move พร้อม ✔/✘ — authority ที่ดีที่สุดของ "ใช้ได้/ไม่ได้" | `[VERIFIED]` | Bulbapedia (อ้างในเอกสาร 01 §7.1) |

---

## 2. Move — กติกาที่กระทบ Team Builder

### 2.1 PP scheme (ยืนยันแล้ว)

| PP ใน Champions | มาจาก PP ใน Scarlet/Violet |
|---|---|
| 8 | 5 |
| 12 | 10 |
| 16 | 15 |
| 20 | ≥20 |

- ปรับ "PP ของ move ทั้งหมด" เป็นค่าคงที่ 4 ระดับ — Serebii ระบุว่า **ไม่ลงรายละเอียดทีละ move เพราะปริมาณมาก** `[VERIFIED]`
- มีข้อยกเว้นที่ถูกแก้มือ: Protect / Detect / Baneful Bunker / King's Shield / Spiky Shield = **8 PP** (เดิม 12) · Beak Blast = 8 (เดิม 16) · Night Slash = 20 (เดิม 16) · Sandstorm / Snowscape = 8 (เดิม 12) · Wish / Strength Sap = 8 (เดิม 12) `[VERIFIED]` (Bulbapedia, Serebii)
- **ผลต่อระบบ:** ห้ามเก็บ `pp` จาก SV ลงตาราง move ตรง ๆ → `move_version_data.pp` ต้องเป็นค่าของ Champions

### 2.2 Move ที่ถูกเปลี่ยนค่า (Serebii "Updated Attacks" — S/V vs Champions)

| Move | S/V (PP / BP / Acc / chance) | Champions | หมายเหตุ |
|---|---|---|---|
| Growth | 20 / — / 101 | 20 / — / 101 (effect เดิม) | ไม่เปลี่ยนตัวเลข แต่ effect ยังเหมือนเดิม |
| Screech | 40 / — / 85 | 20 / — / **100** | PP ลด, accuracy ขึ้น |
| Crabhammer | 10 / 100 / 90 | 12 / 100 / **95** | +1 stage Critical-Hit Ratio |
| Rock Slide | 10 / 75 / 90 / 30% | 12 / 75 / **95** / **20%** | accuracy/flinch |
| Slash | 20 / **70** / 100 | 20 / **80** / 100 | +1 stage crit ratio |
| First Impression | 10 / 90 / 100 | 12 / **100** / 100 | ใช้ได้เฉพาะ turn แรกที่ลงสนาม |
| Beak Blast | 15 / 100 / 100 | **8** / **120** / 100 | — |
| Grav Apple | 10 / 80 / 100 | 12 / **90** / 100 | — |
| Meteor Assault | 5 / 150 / 100 | **8** / **170** / 100 | ได้ Recharging status |
| Infernal Parade | 15 / 60 / 100 / 30 | 16 / **65** / 100 / 30 | — |
| Revival Blessing | 1 / — / 101 | 1 / — / **—** | — |

`[VERIFIED]` ทุกแถว (Serebii Updated Attacks)

### 2.3 Move ที่เปลี่ยนกลไก (ไม่ใช่แค่ตัวเลข)

| Move | การเปลี่ยน | Tag |
|---|---|---|
| Snap Trap | type เปลี่ยน Grass → **Steel** | `[VERIFIED]` (Bulbapedia) |
| Toxic Thread | ลด Speed **2 stages** (เดิม 1) | `[VERIFIED]` |
| Slash / Trop Kick / Psyshield Bash | BP 70 → **80 / 85 / 90** | `[VERIFIED]` |
| Apple Acid / Fire Lash / Grav Apple / Spirit Shackle | BP 80 → **90** (Grav Apple 80→90) | `[VERIFIED]` |
| First Impression | BP 90 → **100** | `[VERIFIED]` |
| Beak Blast / Mountain Gale | BP 100 → **120** | `[VERIFIED]` |
| Meteor Assault | BP 150 → **170** | `[VERIFIED]` |
| Bone Rush / Infernal Parade / Snipe Shot / Night Daze | BP +5 (30 / 65 / 85 / 90) | `[VERIFIED]` |
| Crabhammer / Syrup Bomb | accuracy +5 (95% / 90%) | `[VERIFIED]` |
| Make It Rain | accuracy 100 → **95**, ลด Sp.Atk **2 stages** (เดิม 1) | `[VERIFIED]` |
| Iron Head / Moonblast | secondary chance **20% / 10%** | `[VERIFIED]` |
| Dire Claw | chance **50% → 30%**, นับเป็น **slicing move** | `[VERIFIED]` |
| Crush Claw / Dragon Claw / Shadow Claw | นับเป็น **slicing move** | `[VERIFIED]` |
| Dragon Cheer | นับเป็น **sound-based move** | `[VERIFIED]` |
| Double Shock | นับเป็น **punching move** | `[VERIFIED]` |
| **Fake Out / First Impression** | ใช้ไม่ได้ในเทิร์นที่เพิ่งสลับเข้าสนาม (ถ้าโดนบังคับผ่าน Encore → ใช้ Struggle) | `[VERIFIED]` |
| Freeze-Dry | **ไม่ทำให้ Frozen ได้อีก** | `[VERIFIED]` |
| Salt Cure | damage 1/16 ต่อเทิร์น, **1/8 กับ Water/Steel** | `[VERIFIED]` |
| Rage Fist | power **รีเซ็ตเมื่อสลับออก**, เพดาน 350 BP | `[VERIFIED]` |
| Milk Drink | เลือก heal ให้ **ally** ได้ | `[VERIFIED]` |
| Encore | ถ้าถูกบังคับใช้ move อื่น ให้ใช้ที่ **priority ปกติของ move นั้น** | `[VERIFIED]` |

> **ผลต่อระบบ:** `move_version_data` ต้องเก็บ `power`, `accuracy`, `pp`, `priority?`, `secondary_chance`, `effect` **ต่อ `game_version_id`** — ตรงตาม schema ที่ออกแบบไว้ และ **ห้ามใช้ค่าจาก SV**

### 2.4 Move ที่ถูกถอดจาก movepool (learnset)

| เวอร์ชัน | โปเกมอน | Move ที่ถูกถอด |
|---|---|---|
| 1.2.0 (M-C) | Politoed | Pound |
| 1.2.0 (M-C) | Archaludon | Mirror Coat, Metal Burst |
| 1.3.0 (M-D) | Politoed | (ยืนยันซ้ำใน Serebii patch notes) |

`[VERIFIED]` · และ Bulbapedia ระบุว่า **move บางตัวใช้ไม่ได้ทั้งเกม** เช่น Psybeam, Knock Off (Incineroar) — ถ้าโปเกมอนจาก HOME มี move เหล่านี้ จะใส่ทีมไม่ได้จนกว่าจะเปลี่ยนใน Training `[VERIFIED]`

### 2.5 Move ใหม่ใน Regulation

| Regulation | Move ใหม่ (ตาม Pokémon Zone) | Tag |
|---|---|---|
| M-D | Conversion, Conversion 2, Crush Grip, Doodle, Dragon Energy, Luster Purge, Magma Storm, Mist Ball, Order Up, Thunder Cage | `[NEEDS VERIFICATION]` (แหล่งเดียว — ไม่ปรากฏในประกาศทางการ) |

### 2.6 Move ที่โปเกมอน "เรียนได้ใหม่" ใน v1.3.0 (ไม่ใช่ move ใหม่ของเกม)

Psych Up (Alakazam, Starmie, Mr. Mime, Mawile, Altaria, Castform, Absol, Roserade, Weavile, Rotom + Rotom forms, Liepard, Musharna, Audino, Cofagrigus, Slurpuff, Drampa, Annihilape), Slack Off (Emboar), Roost (Beedrill, Hydreigon), Tailwind (Emolga), Wonder Room (Umbreon), Play Rough (Vaporeon, Jolteon, Flareon, Espeon, Umbreon, Leafeon, Glaceon) `[VERIFIED]` (official + Serebii + Game8 ตรงกัน)

> **ข้อควรระวัง:** สื่อบางเจ้าอาจรายงานชุดนี้เป็น "New Moves" — ในระบบให้แยกเป็น `form_learnset` ไม่ใช่ `move` ใหม่

---

## 3. Items

### 3.1 ภาพรวม

| # | ข้อสรุป | Tag |
|---|---|---|
| 3.1.1 | จำนวน item ทั้งหมด **ไม่ทราบจากแหล่งทางการ** (community dataset 583 = item ทั้งไฟล์เกม รวมที่ไม่ใช้ถือ) | `[NEEDS VERIFICATION]` |
| 3.1.2 | รายการที่ยืนยันได้จาก Serebii Items (M-C) = **≥48 held items** (หน้า summary ถูกตัดรายการ) | `[VERIFIED]` (ว่ามีรายการเหล่านี้) |
| 3.1.3 | แหล่งที่มาในเกมมี 2 แบบ: **Beginning** (ได้ตอนเริ่ม) และ **Shop** (ซื้อด้วย VP) — มีราคา 700 / 1,000 VP | `[VERIFIED]` |
| 3.1.4 | Item Clause: ห้าม item ซ้ำในทีม 1 ตัว | `[VERIFIED]` |
| 3.1.5 | M-D เพิ่ม 8 item (Choice Band, Toxic Orb, Flame Orb, Choice Specs, Weakness Policy, Assault Vest, Adrenaline Orb, Mirror Herb) | `[VERIFIED]` 2 แหล่ง (MetaVGC + Pokémon Zone) |

### 3.2 รายการ item ที่ยืนยันแล้ว (M-C, จาก Serebii Items)

| Item | ราคา / แหล่งที่มา | Effect ย่อ |
|---|---|---|
| Air Balloon | Shop 1,000 VP | ลอย ไม่โดน Ground; แตกเมื่อโดน |
| Big Root | Shop 700 VP | HP-stealing move ฟื้น HP มากขึ้น |
| Binding Band | Shop 700 VP | binding move แรงขึ้น |
| Black Belt | Shop 700 VP | Fighting +20% |
| Black Glasses | Shop 700 VP | Dark +20% |
| Bright Powder | Beginning | ลด accuracy ของฝ่ายตรงข้าม |
| Charcoal | Shop 700 VP | Fire +20% |
| Choice Scarf | Beginning | Speed สูงขึ้น แต่ใช้ move เดียว |
| Damp Rock | Shop 700 VP | Rain นานขึ้น |
| Dragon Fang | Shop 700 VP | Dragon +20% |
| Electric Seed | Shop 700 VP | Defense +1 เมื่อ Electric Terrain |
| Expert Belt | Shop 1,000 VP | move ที่ super effective แรงขึ้น |
| Fairy Feather | Shop 700 VP | Fairy +20% |
| Focus Band | Beginning | อาจรอดตายเหลือ 1 HP |
| Focus Sash | Beginning | รอดตาย 1 HP (ครั้งเดียว, HP เต็ม) |
| Grassy Seed | Shop 700 VP | Defense +1 เมื่อ Grassy Terrain |
| Hard Stone | Shop 700 VP | Rock +20% |
| Iron Ball | Shop 1,000 VP | ลด Speed, โดน Ground ได้ |
| King's Rock | Beginning | อาจ flinch |
| Leek | Shop 700 VP | crit ratio (Farfetch'd/Sirfetch'd) |
| Leftovers | Beginning | ฟื้น HP ทุกเทิร์น |
| Life Orb | Shop 1,000 VP | +30% damage, เสีย HP |
| Light Ball | Shop 1,000 VP | Pikachu Atk/SpA ×2 |
| Light Clay | Shop 1,000 VP | Reflect/Light Screen นานขึ้น |
| Magnet | Shop 700 VP | Electric +20% |
| Mental Herb | Shop 1,000 VP | ลบ move-binding ครั้งเดียว |
| Metal Coat | Shop 700 VP | Steel +20% |
| Metronome | Shop 700 VP | move ที่ใช้ซ้ำแรงขึ้น |
| Miracle Seed | Shop 700 VP | Grass +20% |
| Misty Seed | Shop 700 VP | Sp.Def +1 เมื่อ Misty Terrain |
| Muscle Band | Shop 700 VP | physical move +10% |
| Mystic Water | Shop 700 VP | Water +20% |
| Never-Melt Ice | Shop 700 VP | Ice +20% |
| Normal Gem | Shop 1,000 VP | Normal +30% ครั้งเดียว |
| Poison Barb | Shop 700 VP | Poison +20% |
| Psychic Seed | Shop 700 VP | Sp.Def +1 เมื่อ Psychic Terrain |
| Quick Claw | Beginning | อาจได้จังหวะก่อน |
| Red Card | Shop 1,000 VP | โดนโจมตี → ฝ่ายตรงข้ามสลับออก |
| Rocky Helmet | Shop 1,000 VP | ตอบโต้ contact |
| Scope Lens | Shop 1,000 VP | crit ratio ขึ้น |
| Sharp Beak | Shop 700 VP | Flying +20% |
| Shell Bell | Shop 700 VP | ฟื้น HP ตามดาเมจ |
| Silver Powder | Shop 700 VP | Bug +20% |
| Smooth Rock | Shop 700 VP | Sandstorm นานขึ้น |
| Soft Sand | Shop 700 VP | Ground +20% |
| Terrain Extender | Shop 700 VP | terrain นานขึ้น |
| Twisted Spoon | Shop 700 VP | Psychic +20% |
| White Herb | Beginning | คืน stat ที่ถูกลด ครั้งเดียว |

`[VERIFIED]` (การมีอยู่ + ราคา ณ หน้า Serebii Items) · **ยังไม่ครบ**: รายการ M-C อาจมี item อื่นอีก (page แสดงแบบมี pagination) และ M-D 8 รายการยังไม่ปรากฏใน listing นี้ `[NEEDS VERIFICATION]`

### 3.3 ประเภท item ที่พบ

- type boosters (silk scarf pattern), seeds (Electric/Grassy/Misty/Psychic), defensive (Focus Sash/Band, Rocky Helmet, Red Card), utility (Mental Herb, White Herb, Air Balloon, Quick Claw), healing (Leftovers, Shell Bell, Big Root), offensive (Life Orb, Expert Belt, Muscle Band), terrain/weather extenders, crit (Scope Lens, Leek), Mega Stones (ซื้อแยก 2,000 VP ตาม Victory Road)

---

## 4. Abilities

### 4.1 Ability ใหม่ (Serebii "New Abilities")

| Ability | Effect | Tag |
|---|---|---|
| Piercing Drill | contact move ทะลุ Protect ได้ 25% damage | `[VERIFIED]` |
| Dragonize | Normal move → Dragon, +20% power | `[VERIFIED]` |
| Eelevate | ลอย (immune Ground + Spikes/Toxic Spikes/Sticky Web), KO แล้ว stat สูงสุด +1 | `[VERIFIED]` |
| Mega Sol | ใช้ move ราวกับ sunlight แม้ไม่ใช่ (ทำงานเฉพาะ Mega) | `[VERIFIED]` |
| Fire Mane | Fire move +50% | `[VERIFIED]` |

- Bulbapedia ระบุว่ามี **7** ability ใหม่สำหรับ Mega Evolution: Dragonize, Mega Sol, Piercing Drill, **Spicy Spray**, Eelevate, Fire Mane, **Aura Guard** — Serebii summary แสดง 5 → Spicy Spray และ Aura Guard `[NEEDS VERIFICATION]` (Serebii มีหน้า "New Mega Evolution Abilities" แยก ต้องดึงเพิ่ม)

### 4.2 Ability ที่ถูกแก้ (v1.3.0 / Bulbapedia + Serebii)

| Ability | ก่อน | หลัง | Tag |
|---|---|---|---|
| Flash Fire | Fire move ไม่ทำงาน → ได้ Flash Fire status | ได้ **Fire Boost** status และคงอยู่แม้ Mega | `[VERIFIED]` |
| Stalwart | กัน draw-in | **ไม่สนใจ substitute** ด้วย | `[VERIFIED]` |
| Healer | 30% | **50%** | `[VERIFIED]` |
| Unseen Fist | 100% ทะลุ Protect | **25%** | `[VERIFIED]` |
| Run Away | — | ทำงานเมื่อ **สลับออก** | `[VERIFIED]` |

- Ability ที่เปลี่ยนค่าใหม่ทุก patch → ต้องเก็บ `ability_version_data` หรือ `effect` + `game_version_id` (schema: เพิ่มตารางถ้าจำเป็น)

### 4.3 กติกา ability ที่ผูกกับโปเกมอน

- Ability ใช้ได้ตามปกติของโปเกมอนั้น รวม **Hidden Ability** และ **event-exclusive** `[VERIFIED]` (Victory Road)
- มีการเปลี่ยน ability ได้ใน Training (400 VP หรือ Training Ticket) `[VERIFIED]` (Serebii Training)
- Ability บางตัวมีเฉพาะ Mega form → `form_ability` ต้องเก็บต่อ form ไม่ใช่ต่อ species

---

## 5. ผลกระทบต่อ Schema (อัปเดตจาก Step 2)

1. **`move_version_data` ยืนยันความจำเป็น** — ค่าจริงทุกตัว (power/accuracy/PP/effect chance) ต้องผูก `game_version_id` เพราะ patch เปลี่ยนตลอด
2. **`item` ต้องมี `acquisition`** (`BEGINNING` / `SHOP` / `EVENT` / `MEGA_STONE`) และ `vp_price` (700/1,000/2,000) — ใช้แสดงต้นทุนใน Team Builder
3. **`move.flags` = ค่า Champions** (slicing / sound / punching / bullet / wind / contact) — ไม่ใช่ค่า SV และต้องอัปเดตเมื่อ patch เปลี่ยน (เช่น Crush Claw กลายเป็น slicing); ค่าที่เก็บจริงดู `docs/design/01-schema.md` §11
4. **`form_learnset` ต้องรองรับการถอด move** — record ที่ถูกถอดต้องหายไป ไม่ใช่ `is_legal=false` ค้าง (หรือเก็บ `removed_in` เพื่อ audit)
5. **`ability` ต้องมี version data** ถ้าจะเก็บ effect ที่เปลี่ยน (Flash Fire/Stalwart) — เพิ่ม `ability_version_data(ability_id, game_version_id, effect)`
6. **`move_availability` ยังจำเป็น** สำหรับ move ที่ใช้ไม่ได้ทั้งเกม (Psybeam, Knock Off) — เป็น gate ก่อน validate learnset
7. **`training_cost` ยืนยันรูปแบบ**: Serebii = Stat 2 VP, Move 100 VP, Nature 200 VP, Ability 400 VP — แต่ยังขัดกับแหล่งสัปดาห์แรก (5/250/500/500) → เก็บต่อ version ตาม C7

```sql
alter table item
  add column acquisition text not null default 'SHOP'
      check (acquisition in ('BEGINNING','SHOP','EVENT','MEGA_STONE')),
  add column vp_price integer;

alter table move_version_data
  add column flags text[] not null default '{}',
  add column crit_stage smallint not null default 0;

create table ability_version_data (
  ability_id      text not null references ability(id) on delete cascade,
  game_version_id text not null references game_version(id),
  effect          text not null,
  status          verification_status not null default 'VERIFIED',
  source_id       text references source(id),
  primary key (ability_id, game_version_id)
);

alter table form_learnset
  add column removed_in text references game_version(id);
```

---

## 6. Ingestion Plan (Step 2 งานนำเข้า)

1. ใช้ **Bulbapedia move availability** เป็น gate หลัก: ✔ = `move_availability.is_usable = true`, ✘ = false (เก็บ `source_id`)
2. ใช้ **Serebii Attackdex Champions** เป็นแหล่งค่าจริง: ดึงทีละหน้า `attackdex-champions/{slug}.shtml` → `move_version_data` (game_version = ปัจจุบัน) + `move_availability`
3. ใช้ **Serebii ItemDex** ดึงทีละหน้า `itemdex/{slug}.shtml` → `item` (+ ราคา/แหล่งที่มาจากหน้า Items)
4. ใช้ **Serebii AbilityDex** + หน้า New/Mega Abilities → `ability` + `ability_version_data`
5. ใช้ **Serebii Pokémon (Available Pokémon)** ดึงหน้า `pokedex-champions/{slug}` ต่อ form → stats/types/abilities + `form_ability`
6. ใช้ **learnset** จาก dataset CC BY 4.0 เป็น seed แล้ว cross-check กับ Serebii ต่อ form
7. ทุก record ที่ยังไม่มีแหล่งยืนยัน → `verification_status = NEEDS_VERIFICATION` และห้ามให้ AI ใช้เป็น Verified Fact
8. ห้าม scrape หน้า summary แบบเหมารวมเป็น source of truth — ใช้เป็น index/discovery เท่านั้น

---

## 7. สิ่งที่ยังค้าง (ต้องดึง/ตรวจเพิ่ม)

| # | รายการ | วิธีปิด |
|---|---|---|
| M1 | จำนวน move ที่ใช้ได้ทั้งหมด | Bulbapedia ✔ count + Serebii Attackdex index |
| M2 | Move ใหม่ 10 ตัวของ M-D | in-game move list |
| M3 | Item ทั้งหมดของ M-C/M-D + ราคา | Serebii Items (pagination) + in-game Shop |
| M4 | Ability ใหม่ 2 ตัว (Spicy Spray, Aura Guard) | Serebii "New Mega Evolution Abilities" |
| M5 | Learnset ต่อ form ของ M-D | dataset + Serebii Pokédex pages |
| M6 | PP ทุก move ใน Champions (ค่าเต็ม) | Serebii attackdex ต่อ move |

---

## 8. Sources (accessed 2026-12-04)

1. https://www.serebii.net/pokemonchampions/moves.shtml — Useable Moves
2. https://www.serebii.net/pokemonchampions/items.shtml — Items (พร้อมราคา VP / Beginning)
3. https://www.serebii.net/pokemonchampions/updatedattacks.shtml — S/V vs Champions
4. https://www.serebii.net/pokemonchampions/newabilities.shtml — New Abilities
5. https://www.serebii.net/pokemonchampions/pokemon.shtml — Available Pokémon list
6. https://www.serebii.net/pokemonchampions/training.shtml — Training costs (2/100/200/400 VP)
7. https://www.serebii.net/pokemonchampions/patch.shtml — v1.2.0 / v1.3.0 notes
8. https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Champions — changes from SV, PP scheme, abilities, stat points
9. https://bulbapedia.bulbagarden.net/wiki/List_of_moves_by_availability_in_Pok%C3%A9mon_Champions — ✔/✘
10. https://www.pokemon.com/us/news/pokemon-champions-balance-patch-update-december-2026 — official balance patch
11. https://www.pokemon-zone.com/champions/regulations/m-d/ — M-D moves/items/Mega (secondary)
12. https://victoryroad.pro/champions-regulations — Mega Stones 2,000 VP, team rules
13. https://metavgc.com/regulations/regulationm-d — M-D item additions (secondary)
