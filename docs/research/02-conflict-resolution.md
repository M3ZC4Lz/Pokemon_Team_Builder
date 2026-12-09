# STEP 1 — CONFLICT RESOLUTION: C1–C8

**ตรวจเมื่อ:** 2026-12-04
**เกมเวอร์ชัน:** 1.3.0 · **Regulation ปัจจุบัน:** M-D (2026-12-02 → 2027-03-03) · **Season:** M-9
**แหล่งที่ใช้ตัดสิน:** champions.pokemon.com (official), pokemon.com news, Play! Pokémon (official X), Serebii (regulation/patch/training/roster pages), VGC Handbook, Bulbapedia, Victory Road

> เอกสารนี้ตอบข้อขัดแย้งใน `01-formats-and-regulations.md` §12 ทีละข้อ พร้อม **ข้อสรุปที่ใช้ตัดสินใจได้** และ **สิ่งที่ยังค้าง**
> ข้อสรุปที่ยังไม่ได้เปิดเกมตรวจเองจะไม่ถูกเขียนว่า VERIFIED

---

## C1 — จำนวน Mega Evolution: 16 (MetaVGC) vs 81 (OpSports)

**หลักฐาน**

- Victory Road (M-B): "**16 new Mega Evolutions**" — เป็นถ้อยคำเรื่อง **ของใหม่** ไม่ใช่ยอดรวม
- MetaVGC (M-B): "Features 224 legal Pokémon, **16 Mega Evolutions**, and 148 held items" — นำตัวเลข "ใหม่" มาใช้เป็นยอดรวม
- Serebii "Available Pokémon": แถว Mega ถูกนับเป็นรายการแยก และมีมากกว่า 16 ตั้งแต่ก่อน M-D (Mega Venusaur, Charizard X/Y, Blastoise, Beedrill, Pidgeot, Raichu X/Y, Clefable, Alakazam, Victreebel, Slowbro, Gengar, Kangaskhan, Starmie, Gyarados, Aerodactyl, Dragonite, Meganium, Feraligatr, Ampharos, Scizor, Heracross, Skarmory, Houndoom, Tyranitar, Sceptile, Blaziken, Swampert, Gardevoir, Sableye, Mawile, Aggron, Medicham, Manectric, Sharpedo, Camerupt, Altaria, Chimecho, Absol/Z, Glalie, Salamence, Metagross, Lopunny, Garchomp/Z, Lucario/Z, Abomasnow, Gallade, Froslass, Excadrill, Audino, Golurk, Chesnaught, Delphox, Greninja, Pyroar, Floette, Meowstic, Malamar, Barbaracle, Dragalge, Hawlucha, Golisopod, Drampa, Falinks, Scovillain, Glimmora, Baxcalibur …)
- M-C เพิ่ม Mega 6 ตัว; M-D เพิ่ม Mega 4 ตัว (Serebii + MetaVGC ตรงกัน)

**ข้อสรุป:** ตัวเลข 16 คือ **"Mega ที่เพิ่มใน M-B"** ไม่ใช่ยอดรวม · ยอดรวม Mega form ใน roster **มากกว่า 70 รายการ** และยังไม่มีการยืนยันตัวเลขสุดท้ายที่แม่นยำ (OpSports ~81 ใน M-C เป็นค่าที่ plausible แต่ยังแหล่งเดียว)

**ผลต่อการออกแบบ:** ห้ามเก็บ `mega_count` เป็นค่าคงที่ ให้ **derive** จาก `regulation_form` + `pokemon_form.is_mega` และเก็บยอดที่ประกาศไว้เป็น metadata ที่มี source เท่านั้น

---

## C2 — จำนวน species: 231 (OpSports, M-C) vs 258 (community dataset)

**หลักฐาน**

- OpSports: 231 species ใน Regulation M-C, "reflected version 1.2.0 as verified on September 19, 2026", และ "includes 81 legal Mega Evolution forms" → นิยาม "species" ในบทความไม่ชัด (นับ Mega รวมหรือไม่)
- Serebii "Available Pokémon": แถวคือ **form** ไม่ใช่ species — Mega, regional form (Alolan Raichu, Galarian/Paldean forms) แยกแถวทั้งหมด
- Bulbapedia: "Not all Pokémon available in Pokémon HOME are present in the game. More Pokémon are added in batches alongside new regulations."
- M-D: เพิ่ม 24 Pokémon (Serebii, MetaVGC, Pokémon Zone ตรงกัน)

**ข้อสรุป:** ไม่มีตัวเลข "species" ตัวเดียวที่ถูกทุกนิยาม — 231 คือ snapshot ของ v1.2.0 ที่นับไม่ชัด และ 258 คือ dataset เดือน เม.ย. ที่ยังไม่ถึง M-C/M-D · **หน่วยจริงของ roster คือ battle-usable form**

**ผลต่อการออกแบบ:** ตาราง `pokemon_form` เป็นหน่วยหลัก, เพิ่ม `species` (dex number) ไว้สำหรับ Species Clause และการจัดกลุ่ม; ตัวเลขสรุปทั้งหมดทำเป็น view/derived · ห้าม hardcode 231/258

---

## C3 — จำนวน item: 148 (MetaVGC, M-B) vs 583 (community dataset)

**หลักฐาน**

- Serebii Regulation M-C ระบุ "Newly Added Items" = **12 รายการ** (Leek, Rocky Helmet, Air Balloon, Red Card, Binding Band, Eject Button, Normal Gem, Terrain Extender, Electric Seed, Psychic Seed, Misty Seed, Grassy Seed) — ไม่ได้ให้ยอดรวม
- MetaVGC: M-B มี 148 held items; M-D เพิ่ม 8 (Choice Band, Toxic Orb, Flame Orb, Choice Specs, Weakness Policy, Assault Vest, Adrenaline Orb, Mirror Herb)
- community dataset: `items/` = 583 รายการ — เป็น **ข้อมูลในไฟล์เกม** ไม่ใช่รายการที่ legal
- VGC Handbook §2.2: Item Clause + "items obtainable through regular gameplay or distribution"

**ข้อสรุป:** 583 = item ทั้งหมดที่มีใน data (รวม non-held/unobtainable/ไม่ถูกใช้) · 148 = ยอด "legal held items" ของ MetaVGC (ยังไม่ได้รับการยืนยันจาก Serebii) · รายการที่ยืนยันได้คือ **12 item ใหม่ของ M-C**

**ผลต่อการออกแบบ:** แยก `item` (คลังข้อมูล) ออกจาก `regulation_item` (legal ต่อ regulation) · ตัวเลข legal = derived · M-D "8 items" เก็บเป็น `NEEDS_VERIFICATION` (แหล่งเดียว)

---

## C4 — Move ใหม่ของ M-D 10 ตัว (Pokémon Zone แหล่งเดียว)

**หลักฐาน**

- Pokémon Zone M-D: Conversion, Conversion 2, Crush Grip, Doodle, Dragon Energy, Luster Purge, Magma Storm, Mist Ball, Order Up, Thunder Cage
- Official patch note (2026-11-18 / 12-02): ระบุ **"New Moves"** = move ที่โปเกมอน *เรียนได้ใหม่* (Psych Up, Slack Off, Roost, Tailwind, Wonder Room, Play Rough) — ไม่ได้ระบุ move ใหม่ของเกม
- Bulbapedia มีหน้า "List of moves by availability in Pokémon Champions" (✔/✘ ครบทุก move) — เป็น authority ที่ดีที่สุดของ move ที่ใช้ได้
- Serebii มี Champions Attackdex แยกจาก SV Attackdex

**ข้อสรุป:** รายการ move ใหม่ 10 ตัว **ยังไม่ยืนยัน** (ไม่ปรากฏในประกาศทางการ) — แต่ move ที่ *ใช้ได้/ไม่ได้* มี authority ชัดเจน (Bulbapedia availability + Champions Attackdex)

**ผลต่อการออกแบบ:** ไม่บล็อก schema · ingestion ใช้ Bulbapedia ✔/✘ + Serebii Attackdex เป็นหลัก; move ใหม่เก็บเป็น candidate ที่มี `status = NEEDS_VERIFICATION` และไม่ถูกใช้เป็น "Verified Fact" ใน AI

---

## C5 — Terastallization มีหรือไม่

**หลักฐาน**

- Bulbapedia (Features): "Artwork of this item and the Pokémon Champions website suggest that other techniques, such as **Z-Moves, Dynamax/Gigantamax, and Terastallization, will also be supported in the future**"
- Victory Road / VGC Handbook: ไม่มี Tera ในกฎการแข่งขัน Champions
- Serebii Regulation M-A…M-D: ไม่มี Tera ใน ruleset
- ข้อมูล community บางเจ้าติดคอลัมน์ "Tera type" — เป็นการ carryover จาก SV tooling ไม่ใช่หลักฐานว่าเกมมี Tera

**ข้อสรุป:** ณ v1.3.0 **ยังไม่มี Terastallization** (และไม่มี Z-Move/Dynamax) — เป็น mechanic ที่ประกาศว่าจะมาในอนาคต

**ผลต่อการออกแบบ:** **ไม่มีฟิลด์ `tera_type`** · เก็บเป็น `mechanic` ที่ผูกกับ `game_version` เผื่ออนาคต (feature flag/ตาราง `mechanic_availability`) ไม่ใช่คอลัมน์ใน `team_slot`

---

## C6 — Las Vegas 2027 ยังใช้ M-C ทั้งที่ M-D เริ่ม 2 ธ.ค. 2026

**หลักฐาน**

- Play! Pokémon (official X, 2026-11-18): "While changes from the v1.3 update will be in full effect by the 2027 Las Vegas Regional Championships, the **#PokemonVGC tournament will still be played on Regulation M-C**."
- Victory Road 2027 calendar: "Regulation Set M-D is the ruleset from 2 December 2026 to 3 March 2027 (**except for the Las Vegas Regional Championships**)"
- Victory Road event page: 2027 Las Vegas Regional = **5–6 December 2026** (สนามจริง 4–6 ธ.ค.), "2027 Season – Ruleset TBD", open team lists
- Official Pokémon.com news: M-D live 1 ธ.ค. 2026 18:00 PST → 2 มี.ค. 2027 17:59 PST (= 2 ธ.ค. 02:00 UTC → 3 มี.ค. 01:59 UTC)

**ข้อสรุป:** ข่าวไม่ได้ขัดกัน — **Regulation ของ event ไม่เท่ากับ Regulation ปัจจุบันของเกม** และ **balance patch (v1.3) ไม่เท่ากับ ruleset (M-C/M-D)** · มี 2 แกนแยกกันชัดเจน:
1. **Ruleset / Regulation** → ควบคุม eligibility (โปเกมอน/move/item ที่อนุญาต) และกำหนดต่อ **event**
2. **Game version (patch)** → ควบคุมค่าจริงของ move/ability/learnset

**ผลต่อการออกแบบ:** `event` ต้องมี `regulation_id` ของตัวเอง + `game_version_id` · Team Builder ต้องให้ผู้ใช้เลือก "เป้าหมาย: Ranked ปัจจุบัน / Event" และ AI ต้องตอบโดยอ้าง ruleset ของ event · นี่คือเหตุผลที่ **ห้ามมี global constant `CURRENT_REGULATION`**

---

## C7 — ราคา VP: 2/100/200/400 vs 5/250/500/500

**หลักฐาน**

- Serebii Training page (ปัจจุบัน): Stat Point **2 VP**, Move **100 VP**, Nature **200 VP**, Ability **400 VP**
- Pokémon France (ต.ค. 2026, อ้าง Serebii): 2 VP/point, alignment 200 VP
- Game8 (เผยแพร่ 2025-07-23 — ก่อนเกมออก): alignment **500 VP**
- GamingProMax / PokéTrainerVault (เม.ย. 2026 — สัปดาห์แรกของเกม): 5 VP/point, move 250 VP, nature 500 VP, ability 500 VP
- Beebom (เม.ย. 2026): 5 VP/point, move 250 VP, alignment 500 VP, ability 500 VP

**การวิเคราะห์:** ทั้งสองชุดตัวเลข **สอดคล้องกันภายในชุดตัวเอง** (2×66 = 132 VP ทั้งชุด; 5×66 = 330 VP ทั้งชุด) → ไม่ใช่การพิมพ์ผิด แต่เป็น **คนละตารางราคา** (คนละช่วงเวลา/คนละเวอร์ชัน) · แหล่งที่เก่าที่สุด (Game8, ก่อน launch) ใช้ชุด 500; แหล่ง สัปดาห์แรกใช้ชุด 5; Serebii ปัจจุบันใช้ชุด 2

**ข้อสรุป:** ยัง **ยืนยันไม่ได้** ว่าชุดไหนคือราคาปัจจุบันของ v1.3.0 — แต่ข้อสรุปเชิงสถาปัตยกรรมชัดเจน: **ราคา VP เปลี่ยนตามเวอร์ชัน และต้องไม่ถูก hardcode**

**ผลต่อการออกแบบ:** ตาราง `training_cost(game_version_id, kind, vp_cost, source_id, status)` · UI แสดงตัวเลขพร้อมป้าย "ตรวจในเกม" จนกว่าจะยืนยัน · ไม่ใช้ราคา VP ในการคำนวณคะแนน/จัดอันดับใด ๆ

**วิธีปิดข้อนี้ (ต้องมีสิทธิ์เข้าเกม):** เปิด Training → เปลี่ยน 1 Stat Point / 1 move / alignment / ability แล้วอ่านราคาที่หน้ายืนยัน (หรือเทียบกับ Training Ticket)

---

## C8 — ไม่มี official ban list แบบเปิด

**หลักฐาน**

- VGC Handbook §2.1.1: eligible = "only Pokémon obtained in Pokémon Champions or transferred from Pokémon HOME"; รายละเอียดให้ดูที่ Pokémon HOME / in-game
- Pokémon HOME news (Season M-9): "Of the Pokémon available in Pokémon Champions, only the Pokémon displayed in **Eligible Pokémon** below are eligible… go to Ranked Battles → Single/Double → **Check Rules**"
- Smogon's Champions formats ban Mythical / Restricted Legendary — เป็น **กฎของ Smogon** ไม่ใช่ของ Champions
- Serebii M-D: "featured the addition of the **first Sub Legendary Pokémon**" (Regirock/Regice/Registeel/Latias/Latios/Heatran/Regigigas/Cobalion/Terrakion/Virizion/Regieleki/Regidrago) → ยืนยันว่า Sub-Legendary ถูกเพิ่มเข้ามา ไม่ได้ถูกแบน

**ข้อสรุป:** **ไม่มี published ban list** — กลไกจริงคือ **Eligible Pokémon list ต่อ regulation** ที่อยู่ในเกม (`Check Rules`) · ไม่มีหลักฐานว่า Restricted Legendary/Mythical ตัวใดอยู่ใน roster ของ Champions (จึงไม่ต้องมี ban list แยก)

**ผลต่อการออกแบบ:** ใช้ `regulation_form.is_eligible` เป็น source of truth (snapshot ต่อ regulation + `source_id`) · ไม่สร้างตาราง ban แยก · ถ้าอนาคตมีข้อจำกัดเพิ่ม ให้ใช้ `regulation_form.restriction` (nullable enum) ไม่ใช่ boolean ชุดใหม่

---

## สรุปการตัดสินใจที่ Step 2 ต้องบังคับ

1. **สองแกนแยกกัน:** `regulation` (eligibility) ≠ `game_version` (ค่าจริง/learnset/patch)
2. **หน่วยหลักคือ form** ไม่ใช่ species; species มีไว้สำหรับ Species Clause และการจัดกลุ่ม
3. **ห้าม hardcode ตัวเลขสรุป** (species/Mega/item count) — ทำเป็น derived view
4. **`event` มี regulation ของตัวเอง** — Las Vegas 2027 ใช้ M-C ทั้งที่เกมเป็น M-D
5. **ไม่มี Tera** — ไม่มีฟิลด์ `tera_type` ใน v1
6. **ราคา VP เป็น config ตาม version** — ห้ามใช้คำนวณหรือแสดงเป็นข้อเท็จจริงโดยไม่มีป้ายกำกับ
7. **Eligible list คือ ban list** — snapshot ต่อ regulation ทุกครั้งที่ดึงข้อมูล
8. **ทุก record ต้องมี provenance** — `source_id`, `data_version`, `last_verified_at`, `verification_status`

---

## สิ่งที่ยังคงค้าง (ไม่บล็อกการออกแบบ schema)

| # | ค้าง | วิธีปิด |
|---|---|---|
| R1 | Move ใหม่ 10 ตัวของ M-D | Serebii Attackdex Champions + in-game move list |
| R2 | ราคา VP ปัจจุบัน (2/100/200/400 หรือ 5/250/500/500) | in-game Training confirmation screen |
| R3 | ยอดรวม Mega form / battle form ที่แน่นอนของ M-D | in-game Pokédex/Check Rules + Serebii roster |
| R4 | จำนวน Stat Alignment (21 ตาม Game8 vs 25 natures ของ core series) | in-game Stat Alignment list |
| R5 | รายการ item legal ทั้งหมดของ M-D (8 รายการจาก MetaVGC) | in-game + Serebii Item Listing |
| R6 | Restricted Legendary/Mythical มีใน roster หรือไม่ | in-game Pokédex |
