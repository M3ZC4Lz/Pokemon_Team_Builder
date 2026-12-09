# STEP 1 — RESEARCH: Pokémon Champions Formats & Regulations

**Document type:** Research findings (Step 1 ของ `plan.md`)
**Scope:** Game formats, battle rules, stat system, regulation structure, data sources
**Research date:** 2026-12-04
**Game version at research time:** v1.3.0 (maintenance 2026-12-02)
**Current regulation:** Regulation Set **M-D** (2026-12-02 → 2027-03-03)
**Current Ranked season:** Season **M-9** (2026-12-02 → 2027-01-06)
**Code written:** ไม่มี (ตรงตามกฎ Step 1 — Research only)

## Tag legend

| Tag | Meaning |
|---|---|
| `[VERIFIED]` | ยืนยันจากแหล่งทางการ หรือ 2+ แหล่งอิสระที่ตรงกัน |
| `[PROPOSED]` | ข้อเสนอ/แนวทางของเรา ยังไม่ใช่ข้อเท็จจริงของเกม |
| `[ASSUMPTION]` | ข้อสมมติที่ใช้เดินหน้าได้ แต่ยังไม่มีหลักฐาน |
| `[NEEDS VERIFICATION]` | มีข้อมูลขัดแย้ง หรือต้องเปิดเกม/แหล่งทางการตรวจซ้ำ |

---

## 1. Game Baseline

| # | Finding | Tag | Source |
|---|---|---|---|
| 1.1 | Pokémon Champions คือเกมแนว battle simulation แบบ free-to-start, online-only, พัฒนาโดย The Pokémon Works | `[VERIFIED]` | Bulbapedia, Nintendo |
| 1.2 | วางจำหน่าย Nintendo Switch 8 เม.ย. 2026 และ iOS / iPadOS / Android 17 มิ.ย. 2026 | `[VERIFIED]` | Bulbapedia, Pokémon.com, Press release 24 มี.ค. 2026 |
| 1.3 | เล่นได้บน Switch 2 (พร้อม patch ปรับกราฟิก) และ cross-platform กับมือถือ | `[VERIFIED]` | Nintendo store page, Official site |
| 1.4 | เป็นซอฟต์แวร์ VGC หลักตั้งแต่ 2026 แทน Scarlet/Violet (ยกเว้นบางภูมิภาคที่ยังใช้ SV) | `[VERIFIED]` | champions.pokemon.com/gameplay, VGC Handbook §1.3 |
| 1.5 | เกมใช้ mechanic หลักของ core series: types, Abilities, moves, items, Mega Evolution | `[VERIFIED]` | Official gameplay page, Bulbapedia |
| 1.6 | รองรับ 10 ภาษา (JP, EN, DE, ES-EU, ES-LA, FR, IT, KO, ZH-Hans, ZH-Hant) — **ไม่มีภาษาไทยในเกม** | `[VERIFIED]` | Bulbapedia, Nintendo store page |
| 1.7 | ชื่อไทยของ Pokémon / Move / Ability / Item จะต้องมาจาก glossary ของเราเอง | `[PROPOSED]` | — (ผลจาก 1.6) |

> **ผลต่อโปรเจกต์:** ภาษาไทยเป็น "translation layer" ของเรา ไม่มีอยู่ในเกม จึงต้องมี glossary + สถานะความครบของการแปลต่อข้อมูลแต่ละรายการ

---

## 2. Battle Modes & Formats (in-game)

| # | Finding | Tag | Source |
|---|---|---|---|
| 2.1 | มี 3 โหมด: **Ranked Battles**, **Casual Battles**, **Private Battles** | `[VERIFIED]` | champions.pokemon.com/en-us/gameplay |
| 2.2 | ทั้ง 3 โหมดเล่นได้ทั้ง **Single Battle** และ **Double Battle** | `[VERIFIED]` | Official gameplay page |
| 2.3 | Ranked Battles มี rank เปลี่ยนแปลงตามผล (Master Ball tier / Champion tier มีอยู่) และได้ VP | `[VERIFIED]` | Official gameplay page, Pokémon HOME news (Season M-9) |
| 2.4 | Private Battle เล่นออนไลน์หรือ local wireless กับเพื่อน/ครอบครัวได้ | `[VERIFIED]` | Nintendo store page |
| 2.5 | Ranked Battle แต่ละฤดูกาลผูกกับ Regulation Set หนึ่งชุด (Season M-9 → M-D) | `[VERIFIED]` | Pokémon HOME news 884 |

---

## 3. In-Game Battle Rules (Ranked)

| # | Rule | Single | Double | Tag |
|---|---|---|---|---|
| 3.1 | จำนวน Pokémon ที่เลือกเข้าสนามจากทีม | 3 จาก 6 | 4 จาก 6 | `[VERIFIED]` |
| 3.2 | ขนาดทีมที่ลงทะเบียน | 3–6 | 4–6 | `[VERIFIED]` |
| 3.3 | ระดับเลเวล | ทุกตัวถูกปรับเป็น Lv.50 | ทุกตัวถูกปรับเป็น Lv.50 | `[VERIFIED]` |
| 3.4 | "Your time" ต่อผู้เล่น | 7 นาที | 7 นาที | `[VERIFIED]` |
| 3.5 | Team preview | 90 วินาที | 90 วินาที | `[VERIFIED]` |
| 3.6 | เวลาต่อเทิร์น | 45 วินาที | 45 วินาที | `[VERIFIED]` |
| 3.7 | ใช้ Pokémon หรือ Item ซ้ำกันไม่ได้ (Species Clause / Item Clause) | ใช่ | ใช่ | `[VERIFIED]` |
| 3.8 | ชนะเมื่อฝ่ายตรงข้ามหมดโปเกมอน หรือหมดเวลา | ใช่ | ใช่ | `[VERIFIED]` |
| 3.9 | ถ้าเวลาหมด ผู้ที่หมดเวลาก่อนเป็นฝ่ายแพ้ | ใช่ | ใช่ | `[VERIFIED]` |
| 3.10 | กรณี draw จาก recoil / explosion ฯลฯ มีกฎแยกในเกม | ไม่ยืนยันรายละเอียด | ไม่ยืนยันรายละเอียด | `[NEEDS VERIFICATION]` |

> **Sources:** Serebii Regulation M-C / M-D pages, Pokémon Zone rules page, Game8 "Available Battle Modes", ChampteamAI regulations.

> **สรุปสำหรับแอป:** **Single = 3v3 จากทีม 6, Double = 4v4 จากทีม 6** — ตัวเลขนี้ต้องเป็นค่าต่อ Format ในฐานข้อมูล ไม่ใช่ค่าคงที่ global

---

## 4. Official VGC Rules (แข่งขันจริง)

| # | Finding | Tag | Source |
|---|---|---|---|
| 4.1 | VGC ใช้ **Double Battle เท่านั้น** | `[VERIFIED]` | Victory Road, VGC Handbook §4.1 |
| 4.2 | ผู้เล่นเลือก 4 จาก 6, ส่งออก 2 ตัวแรกพร้อมกัน (2v2) | `[VERIFIED]` | VGC Handbook §4.1 |
| 4.3 | ไม่มี round timer; จบเมื่อฝ่ายใดฝ่ายหนึ่งเหลือ 0 ตัว หรือหมด game time | `[VERIFIED]` | Victory Road |
| 4.4 | Timers: Team preview 90s, Move 45s, Your time 7 min, Game time 20 min | `[VERIFIED]` | Victory Road, VGC Handbook §4.3.1 |
| 4.5 | Swiss เป็น Bo1 หรือ Bo3 (แนะนำ Bo3 ตั้งแต่ Regional ขึ้นไป); top cut เป็น Bo3 ทั้งหมด | `[VERIFIED]` | Victory Road |
| 4.6 | TPCi ใช้ **open team lists** และสลับ team list กับคู่ต่อสู้ก่อน/หลังแมตช์ | `[VERIFIED]` | Victory Road |
| 4.7 | Team list ต้องแสดง: species (+form/regional variant), Ability, held item, moves ทั้งหมด, **Stat Alignment** | `[VERIFIED]` | Victory Road |
| 4.8 | ต้องลงทะเบียน Battle Team และห้ามเปลี่ยนตลอดการแข่งขัน | `[VERIFIED]` | VGC Handbook §2.1 |
| 4.9 | Pokemon ที่ใช้ได้: ที่ได้จาก Champions (license ชั่วคราว/ถาวร), ที่ส่งมาจาก HOME, ที่ได้จาก event/distribution | `[VERIFIED]` | Victory Road, VGC Handbook §2.1.1 |
| 4.10 | ใช้ move/Ability ที่โปเกมอนตัวนั้นเข้าถึงได้ตามปกติ (รวม Hidden Ability และ event-exclusive) | `[VERIFIED]` | Victory Road |
| 4.11 | Regulation set ยาว 1–3 เดือน, ประกาศล่วงหน้าได้ไม่เกิน 30 วันก่อน event แรกที่ใช้ | `[VERIFIED]` | VGC Handbook §2.1.1 |

---

## 5. Stat System (สำคัญมากต่อ Team Builder)

| # | Finding | Tag | Source |
|---|---|---|---|
| 5.1 | ไม่มี EV — ใช้ **Stat Points** แทน | `[VERIFIED]` | Bulbapedia "Stat point", Game8, Eurogamer |
| 5.2 | รวมสูงสุด **66 points** ต่อโปเกมอน, สูงสุด **32 points ต่อ stat** | `[VERIFIED]` | Bulbapedia, Pokémon France, Vandal |
| 5.3 | 1 point = +1 stat point (คำนวณที่ Lv.50) | `[VERIFIED]` | Bulbapedia, Pokémon France |
| 5.4 | ไม่มี IV ที่ปรับได้ในเกม — stat คำนวณเสมือน IV 31 ทุกตัว | `[VERIFIED]` | Bulbapedia |
| 5.5 | ไม่มีเลเวล/EXP ที่ผู้เล่นจัดการ — ทุกตัวถือเป็น Lv.50 | `[VERIFIED]` | Bulbapedia, Vandal |
| 5.6 | Nature ถูกแทนด้วย **Stat Alignment** (+10% / −10%) | `[VERIFIED]` | Bulbapedia, Eurogamer |
| 5.7 | ปรับ Stat Points ผ่าน Training ด้วย VP หรือ Training Tickets | `[VERIFIED]` | Bulbapedia "Stat point" |
| 5.8 | ต้นทุน: 5 VP ต่อ 1 point ที่เพิ่ม (ลดไม่เสีย VP) | `[VERIFIED]` (หลายแหล่งตรงกัน) | Vandal, Game8 |
| 5.9 | ต้นทุนเปลี่ยน Stat Alignment ≈ 200 VP | `[NEEDS VERIFICATION]` | Pokémon France อ้าง Serebii — ตัวเลขยังไม่ยืนยันซ้ำ |
| 5.10 | ค่า spread ยอดนิยมจากทางการ: 32 Atk/32 Spe/2 HP, 32 SpA/32 Spe/2 HP, 32 HP/32 Atk/2 Spe, 32 HP/32 SpA/2 Spe, 32 HP/32 SpD/2 Spe | `[VERIFIED]` | Pokémon France (อ้างตัวอย่างทางการ) |
| 5.11 | Stat Points ที่ได้จาก HOME transfer แปลงจาก EV (4 EV = point แรก, 8 EV ต่อ point ถัดไป), สูงสุด 65–66 | `[VERIFIED]` | Bulbapedia |

> **ผลต่อแอป:** โมเดล EV/IV/Nature แบบเก่าหลัก **ใช้ไม่ได้** — ต้องใช้ `statPoints{ hp..spe: 0–32, total ≤ 66 }` + `statAlignment` แบบ enum 25 ค่า และแสดงผลที่ Lv.50 IV31

---

## 6. Mega Evolution

| # | Finding | Tag | Source |
|---|---|---|---|
| 6.1 | Mega Evolution เป็น mechanic หลักของเกม ใช้ **Omni Ring** (ไม่ใช่ Mega Ring) | `[VERIFIED]` | Official gameplay page |
| 6.2 | ไม่ใช่ทุกโปเกมอนที่ Mega ได้ — เฉพาะรายชื่อที่โหมดนั้นอนุญาต | `[VERIFIED]` | Victory Road (M-A/M-B/M-C ระบุ "only certain Pokémon are allowed to mega evolve") |
| 6.3 | มี Mega หลายแบบต่อ species (Mega Charizard X/Y, Mega Raichu X/Y, Mega Lucario Z ฯลฯ) | `[VERIFIED]` | Pokémon France roster, OpSports |
| 6.4 | Omni Ring "อาจมีความสามารถอื่นเพิ่มในอนาคต" (เปิดทาง mechanic ใหม่) | `[VERIFIED]` (เป็นถ้อยแถลงทางการ) | Official gameplay page |
| 6.5 | M-C มี **81 legal Mega Evolution forms** | `[NEEDS VERIFICATION]` | Operation Sports (แหล่งเดียว) ขัดกับ MetaVGC ที่ระบุ M-B มี 16 Mega |
| 6.6 | จำนวน Mega ที่ legal ใน M-D = M-C + 4 (Mega Latias, Mega Latios, Mega Heatran, Mega Tatsugiri) | `[NEEDS VERIFICATION]` | MetaVGC / Pokémon Zone (ยังไม่เห็น list ทางการ) |

> ⚠️ **ข้อขัดแย้งที่ต้องแก้:** MetaVGC บอก M-B มี 16 Mega; OpSports บอก M-C มี 81 Mega forms. น่าจะนับต่างกัน (species ที่ Mega ได้ vs จำนวนฟอร์ม Mega) — ต้องตัดสินใจนิยามก่อนใส่ DB

---

## 7. Move / Ability Legality

| # | Finding | Tag | Source |
|---|---|---|---|
| 7.1 | **ไม่ใช่ทุก Move ใน core series ที่ใช้ได้** — Bulbapedia มีหน้ารายการ ✔/✘ ครบทุก move | `[VERIFIED]` | Bulbapedia "List of moves by availability in Pokémon Champions" |
| 7.2 | ตัวอย่าง move ที่ถูกปิด: Pound, Karate Chop, Scratch, Pay Day, Psybeam | `[VERIFIED]` | Bulbapedia (รายการขีดฆ่า) |
| 7.3 | ถ้าโปเกมอนจาก HOME รู้ move ที่ไม่ allowed จะใส่ทีมไม่ได้จนกว่าจะเปลี่ยน move ใน Training | `[VERIFIED]` | Official site (JP), Bulbapedia |
| 7.4 | Learnset เปลี่ยนได้ทุก patch — v1.3 (2 ธ.ค. 2026) เพิ่ม Psych Up, Slack Off, Roost, Tailwind, Wonder Room, Play Rough ให้โปเกมอนหลายตัว | `[VERIFIED]` | pokemon.com balance patch, Serebii, Game8 |
| 7.5 | Move ถูกปรับค่าได้ทุก patch (เช่น Rock Slide 90→95% acc, 30→20% flinch; Screech 85→100%) | `[VERIFIED]` | pokemon.com balance patch, PocketMonsters |
| 7.6 | Ability ถูกปรับได้ทุก patch (Flash Fire → Fire Boost status; Stalwart แก้ effect) | `[VERIFIED]` | pokemon.com balance patch |
| 7.7 | Move ถูก **ถอดออกจาก movepool** ได้ (เช่น Politoed – Pound; Archaludon – Mirror Coat, Metal Burst) | `[VERIFIED]` | Serebii patch notes |
| 7.8 | มี move ใหม่เพิ่มใน regulation (M-D: Conversion, Conversion 2, Crush Grip, Doodle, Dragon Energy, Luster Purge, Magma Storm, Mist Ball, Order Up, Thunder Cage) | `[VERIFIED]` | Pokémon Zone M-D page |
| 7.9 | ไม่มี Terastallization ในปัจจุบัน | `[NEEDS VERIFICATION]` | ไม่มีใน rules/timers/clauses ของ VGC และไม่มีในคู่มือ; แต่ Pokémon Zone ระบุว่า "อาจเพิ่ม mechanic เช่น Terastallization ในอนาคต" และข้อมูล community บางเจ้าติดคอลัมน์ Tera |
| 7.10 | Hidden Ability และ event-exclusive move/Ability ใช้ได้ตามปกติ | `[VERIFIED]` | Victory Road |

> **ผลต่อแอป:** ห้าม hardcode "โปเกมอนตัวนี้เรียน move นี้ได้" จากข้อมูล SV — ต้องมีตาราง `learnset` + `move_availability` ที่ version ได้ และ UI ต้องกรอง move ตาม `gameVersion` + `regulation`

---

## 8. Held Items

| # | Finding | Tag | Source |
|---|---|---|---|
| 8.1 | Item Clause: ห้าม Item ซ้ำในทีม | `[VERIFIED]` | Victory Road, VGC Handbook §2.2 |
| 8.2 | ใช้ Item ที่ได้จาก gameplay ปกติ หรือ distribution/event | `[VERIFIED]` | VGC Handbook §2.2 |
| 8.3 | M-B มี **148 held items** | `[NEEDS VERIFICATION]` | MetaVGC (แหล่งเดียว) |
| 8.4 | M-D เพิ่ม 8 items: Choice Band, Toxic Orb, Flame Orb, Choice Specs, Weakness Policy, Assault Vest, Adrenaline Orb, Mirror Herb | `[VERIFIED]` (2 แหล่ง) | MetaVGC, Pokémon Zone |
| 8.5 | Community dataset มี item 583 รายการ (= ทุก item ในเกม data ไม่ใช่ legal ทั้งหมด) | `[NEEDS VERIFICATION]` | otterlyclueless/pokemon-champions-data |

---

## 9. Ban / Restriction List

| # | Finding | Tag | Source |
|---|---|---|---|
| 9.1 | Official rules ระบุเพียง "ดูรายชื่อ eligible/restricted ที่ Pokémon HOME" — ไม่มี ban list แบบตายตัวใน rules page | `[VERIFIED]` | VGC Handbook §2.1.1 |
| 9.2 | Smogon's Champions formats (ไม่ใช่ทางการ) ban Mythical, Restricted Legendary / Special Pokémon | `[VERIFIED]` (ว่า Smogon ban) | Smogon Champions dex |
| 9.3 | M-D "เพิ่ม Sub Legendary ครั้งแรก" (Regirock/Regice/Registeel/Latias/Latios/Heatran ฯลฯ) — แปลว่า M-C ไม่มี Sub Legendary | `[VERIFIED]` | Serebii Regulation M-D |
| 9.4 | รายชื่อ Pokémon ที่ banned ใน M-D (ถ้ามี) | `[NEEDS VERIFICATION]` | ต้องดึงจาก in-game "Check Rules" |
| 9.5 | จำนวน species: M-C = 231 species (v1.2.0), M-D = +24 | `[VERIFIED]` (OpSports + MetaVGC ตรงกันเรื่อง +24) | OpSports, MetaVGC |
| 9.6 | จำนวน playable characters = 258 (community dataset) | `[NEEDS VERIFICATION]` | ชุดข้อมูลอาจรวม form หรืออัปเดตก่อน M-D |

---

## 10. Regulation Timeline (ณ 2026-12-04)

| Regulation | ช่วงเวลา | สถานะ | Notes | Tag |
|---|---|---|---|---|
| M-A | 2026-04-08 → 2026-06-17 | Past | Launch ruleset, Mega เปิดใช้ | `[VERIFIED]` |
| M-B | 2026-06-17 → 2026-09-09 | Past | Mobile launch; +22 Pokémon; +16 Mega (MetaVGC) | `[VERIFIED]` |
| M-C | 2026-09-09 → 2026-12-02 | Past | v1.2; +24 Pokémon, +6 Mega (รวม Z Mega 3 ตัว); ใช้ใน VGC รวมถึง LAIC | `[VERIFIED]` |
| **M-D** | **2026-12-02 → 2027-03-03** | **Active** | v1.3; +24 Pokémon, +4 Mega, +8 items; Sub Legendary ชุดแรก | `[VERIFIED]` |
| Season M-9 | 2026-12-02 → 2027-01-06 | Active | Season แรกของ M-D; Master Ball Rank 1–3 เปิด 2026-12-09 | `[VERIFIED]` |
| Season M-8 | 2026-11-04 → 2026-12-02 | Past | Season ที่ 3 ของ M-C | `[VERIFIED]` |

> **ฤดูกาล Ranked ≠ Regulation:** Season เปลี่ยนถี่กว่า (ตามข้อมูล Serebii: M-8 เริ่ม 4 พ.ย., M-9 เริ่ม 2 ธ.ค.) — โมเดลข้อมูลต้องแยก `Season` ออกจาก `Regulation`

### รายละเอียด M-D (Regulation ปัจจุบัน)

**โปเกมอนใหม่ 24 ตัว:** Grumpig, Flygon, Zangoose, Seviper, Kecleon, Regirock, Regice, Registeel, Latias, Latios, Porygon-Z, Heatran, Regigigas, Cryogonal, Cobalion, Terrakion, Virizion, Greninja (Battle Bond), Regieleki, Regidrago, Grafaiai, Flamigo, Dondozo, Tatsugiri `[VERIFIED]` (MetaVGC)

**Mega ใหม่ 4 ตัว:** Mega Latias, Mega Latios, Mega Heatran, Mega Tatsugiri `[VERIFIED]` (MetaVGC, Pokémon Zone)

**Item ใหม่ 8 ตัว:** Choice Band, Toxic Orb, Flame Orb, Choice Specs, Weakness Policy, Assault Vest, Adrenaline Orb, Mirror Herb `[VERIFIED]`

**Move ใหม่ 10 ตัว:** Conversion, Conversion 2, Crush Grip, Doodle, Dragon Energy, Luster Purge, Magma Storm, Mist Ball, Order Up, Thunder Cage `[NEEDS VERIFICATION]` (Pokémon Zone แหล่งเดียว — ควรยืนยันจาก Serebii/in-game)

---

## 11. Data Sources & APIs — ผลการตรวจสอบ

| Source | สิ่งที่ให้ได้ | รูปแบบ | License / เงื่อนไข | Tag |
|---|---|---|---|---|
| **championsbattledata.com/api** | Battle data รายวัน, rankings, ต่อ Pokémon/format, season (เช่น `season=M4`), CSV/JSON | REST + static | ต้องอ่าน Terms; ระบุว่าใช้ Showdown internal names | `[VERIFIED]` (ว่า API มีอยู่จริง) |
| **champs.pokedb.tokyo/opendata** | Top-ranked teams (Singles/Doubles) CSV/JSON, 6 ตัว/ทีม, rank, rating, item, Tera type | CSV (UTF-8 BOM) / JSON | Open data ของชุมชน; ไม่มี TN/ชื่อผู้เล่น | `[VERIFIED]` |
| **poke.itlibra.com/opendata** | Usage stats รายเดือน: Champions Singles (87,848 battles) / Champions Doubles (1,649,648 battles) ต.ค. 2026, top abilities/items/moves/teammates | CSV / JSON | มี Terms of use; ต้อง attribute | `[VERIFIED]` |
| **github.com/pokepc/dataset** | Pokémon/Game/Dex schema + `loadGameSet('champions')` (base + Champions mods), i18n text แยกไฟล์ | JSON + npm lib | ต้องอ่าน license ของ repo | `[VERIFIED]` |
| **github.com/otterlyclueless/pokemon-champions-data** | Base stats, 900 moves, 191 abilities, 583 items, 25 natures, learnsets, 18×18 type chart, mechanics docs, SP system | JSON | **CC BY 4.0**; v1.1.0 (2026-04-16) — เก่ากว่า M-D; อ้าง Showdown + Serebii | `[VERIFIED]` |
| **github.com/projectpokemon/champout** | Text dumps จาก ROM/master data (rom-txt, masterdata, rental pools) | Text | MIT (ตัวโปรแกรม), ตัว data มีประเด็นลิขสิทธิ์ | `[VERIFIED]` |
| **PokéAPI** | ได้รับการร้องขอให้รองรับ Champions (issue #1484 ปิดเป็น completed 18 เม.ย. 2026) → มี Champions pokédex แล้ว | REST | PokéAPI license; อาจ lag ตาม patch | `[VERIFIED]` (ว่าเพิ่มแล้ว) / `[NEEDS VERIFICATION]` (ความครบของ item/move ล่าสุด) |
| **Smogon Showdown Dex `/champions/`** | Formats `vgc26-regulation-m-a`, `m-b` + learnsets/items | Web/JSON (Showdown data) | Smogon/Showdown license; **มี Champions dex แยกจาก SV** | `[VERIFIED]` |
| **Victory Road** | กฎ VGC ทางการ, regulation ranges, รายชื่อ allowed Pokémon/Mega | บทความ/รูป | อ้างอิงได้ ต้อง credit | `[VERIFIED]` |
| **Serebii** | Ranked regulation pages (M-A…M-D), patch notes, move availability | HTML | ห้าม scrape เชิงพาณิชย์ — ต้องขออนุญาต/เคารพ robots | `[VERIFIED]` (ว่ามีข้อมูล) / `[NEEDS VERIFICATION]` (สิทธิ์ใช้งาน) |
| **Bulbapedia** | Move availability list, stat point mechanics, game mechanics | Wiki | CC BY-SA — ต้อง attribute + share-alike | `[VERIFIED]` |
| **Pokémon ทางการ (champions.pokemon.com, pokemon.com news, Pokémon HOME news)** | แหล่งจริงขั้นสูงสุด: gameplay, patch notes, season, eligible | HTML | ใช้ข้อเท็จจริง + อ้างอิงได้ | `[VERIFIED]` |

### Source priority ที่จะใช้ในระบบ

1. Official Pokémon Champions / Pokémon HOME announcements / VGC Handbook → `VERIFIED` เท่านั้น
2. Victory Road / Smogon Champions dex / Serebii → fact รอง ต้อง cross-check กับ (1)
3. Community datasets (CC BY 4.0) → ใช้เป็น seed data แล้ว mark `verification_status`
4. ข้อมูลจาก SV/Showdown รุ่นเก่า → ใช้ได้เฉพาะเมื่อผ่านการเทียบกับ Champions

---

## 12. Conflicts & Gaps — **RESOLVED** (2026-12-04)

> ผลตรวจสอบ C1–C8 กับ Serebii / official rules / Play! Pokémon: [`02-conflict-resolution.md`](02-conflict-resolution.md). ตารางด้านล่างถูกเก็บไว้เป็น **historical log** (สถานะเดิมก่อนตรวจ)

| # | ข้อสรุป | สถานะ |
|---|---|---|
| C1 | 16 = Mega ที่ **เพิ่มใน M-B** ไม่ใช่ยอดรวม; ยอดรวมต้อง derive จาก roster (>70 forms) | resolved |
| C2 | ไม่มีตัวเลข roster ตายตัว — Serebii นับทุก form เป็นแถวแยก; 231 คือ snapshot เก่า (v1.2.0) | resolved |
| C3 | 583 = item ทั้งหมดในไฟล์เกม (รวมที่ใช้ไม่ได้); 148/8 เป็นยอดของ MetaVGC | resolved |
| C4 | 10 move ใหม่ของ M-D ยังไม่ยืนยัน — ใช้ Bulbapedia availability + Serebii Attackdex | needs verification (ไม่บล็อก schema) |
| C5 | Terastallization **ยังไม่มีในเกม** (Bulbapedia: "will be supported in the future") | resolved |
| C6 | Las Vegas 2027 (4–6 ธ.ค. 2026) ใช้ **M-C** ตามประกาศ Play! Pokémon | resolved |
| C7 | ราคา VP มี 2 ชุดในแหล่งข้อมูล → เก็บเป็น config ตาม version ไม่ใช่ค่าคงที่ | resolved (เชิงสถาปัตยกรรม) |
| C8 | ไม่มี published ban list — in-game Eligible Pokémon คือ authority | resolved |

### ตารางเดิม (historical log — ก่อนการตรวจสอบ)

| # | ปัญหา | ผลกระทบ | ทางแก้ |
|---|---|---|---|
| C1 | จำนวน Mega: 16 (MetaVGC M-B) vs 81 forms (OpSports M-C) | นับผิดทั้งตาราง Mega eligibility | ตัดสินนิยาม: 1 record = 1 Mega *form* (เช่น Mega Charizard X แยกจาก Y) |
| C2 | จำนวน species: 231 (M-C, OpSports v1.2.0) vs 258 characters (dataset เม.ย.) | roster ไม่ตรง | ยึด in-game Pokédex ของ M-D เป็น source of truth |
| C3 | จำนวน item: 148 (M-B, MetaVGC) vs 583 (dataset) | ตัวเลข "item legal" พอง | แยก `item_available` (ในเกม) vs `item_legal` (ต่อ regulation) |
| C4 | Move ใหม่ M-D 10 ตัว (Pokémon Zone แหล่งเดียว) | อาจพลาด/เกิน | ยืนยันกับ Serebii + in-game |
| C5 | Terastallization มีหรือไม่ | ถ้ามีต้องเพิ่ม field `teraType` | ตรวจ in-game "Check Rules"; ตอนนี้ถือว่า **ไม่มี** (`[ASSUMPTION]`) |
| C6 | PocketMonsters ระบุ "VGC จะยังใช้ M-C ที่ Las Vegas Regional" ขัดกับ M-D เริ่ม 2 ธ.ค. | แอปอาจคำนวณ format ผิดตาม event | ต้องอ่าน event-level regulation ไม่ใช่แค่ regulation ปัจจุบัน |
| C7 | Stat Alignment เปลี่ยนราคา 200 VP (แหล่งเดียว) | แสดงต้นทุนผิด | ยืนยันจาก Serebii/in-game |
| C8 | ไม่มี official ban list แบบเปิด | AI อาจแนะนำโปเกมอนที่ banned | ต้องดึง "Eligible Pokémon" จาก in-game/OPEN data และเก็บเป็น snapshot |
| C9 | Dataset community (v1.1.0) เก่ากว่า M-D | แนะนำ Move/Item ที่ยังไม่มี | ทุก record ต้องมี `dataVersion` + `regulation` + `lastVerified` |

---

## 13. Implications สำหรับขั้นถัดไป (ยังไม่เขียนโค้ด)

1. **Format ต้องเป็น enum ก่อนทุกอย่าง:** `SINGLE_3V3`, `DOUBLE_4V4` (+ `VGC_DOUBLE` ที่ใช้กฎแข่งขัน) — Analysis engine ต้องแยก logic ตามค่านี้ (ตรงตาม plan Step 4)
2. **Regulation + Season แยกกัน:** ตาราง `regulations` (M-A…M-D) และ `seasons` (M-1…M-9) พร้อม FK ไป `regulations`; ข้อมูลโปเกมอน/move/item ผูกกับ regulation ไม่ใช่ผูกกับ "เกม"
3. **Stat model ใหม่:** `statPoints` (0–32/stat, รวม ≤ 66) + `statAlignment` 25 ค่า แทน EV/IV/Nature; คำนวณ stat ที่ Lv.50 IV31
4. **Legality layer:** `move_available` (จาก Bulbapedia ✘ list), `learnset` ต่อ version, `item_legal` ต่อ regulation, `mega_eligible` ต่อ regulation
5. **Patch-driven updates:** balance patch เปลี่ยน move power/accuracy/ability + learnset ทุกครั้ง → ต้องมี `data_version` และ history
6. **Data ingestion:** เริ่มจาก CC BY 4.0 dataset (seed) → cross-check กับ official/Victory Road → mark `verification_status`; ใช้ championsbattledata.com / poke.itlibra / champs.pokedb.tokyo สำหรับ usage/meta
7. **Attribution & licence:** ต้องมีหน้า Credits — Bulbapedia (CC BY-SA), community dataset (CC BY 4.0), Victory Road, Smogon, Serebii (ขออนุญาตก่อนใช้เชิงพาณิชย์)

---

## 14. Summary

- **VERIFIED:** ตัวเกม/แพลตฟอร์ม/วันวางขาย; 3 โหมด + 2 format; กฎ Single 3/6, Double 4/6, Lv.50, timers, clauses; VGC = doubles, Bo1/Bo3, OTS, team list contents; Stat Points 66/32 แทน EV, IV=31, ไม่มีเลเวล; Stat Alignment; Mega ผ่าน Omni Ring; มี move ที่ใช้ไม่ได้ + learnset เปลี่ยนทุก patch; Item Clause; M-A→M-D timeline; M-D roster/items; แหล่งข้อมูลหลักและ API ที่มีจริง
- **PROPOSED:** โครงสร้างข้อมูลที่แยก Regulation/Season/Format, การใช้ CC BY 4.0 dataset เป็น seed, glossary ไทยของเราเอง
- **ASSUMPTION:** ยังไม่มี Terastallization; ตัวเลข VP 200 สำหรับ alignment
- **NEEDS VERIFICATION:** จำนวน Mega forms, จำนวน species/item สุดท้ายของ M-D, move ใหม่ 10 ตัว, ban list ของ M-D, ราคา VP alignment, สิทธิ์การใช้ข้อมูล Serebii/Showdown เชิงพาณิชย์

> สถานะ Step 1: **Research เสร็จในระดับที่เพียงพอจะออกแบบ Schema (Step 2)** — แต่รายการในหัวข้อ 12 ยังต้องตรวจกับ in-game "Check Rules" และ Serebii ก่อนประกาศว่า data layer สมบูรณ์

---

## 15. Sources (accessed 2026-12-04)

1. https://champions.pokemon.com/en-us/gameplay — official gameplay, modes/formats, Omni Ring, VGC 2026
2. https://www.pokemon.com/us/pokemon-video-games/pokemon-champions — release dates, platforms
3. https://press.pokemon.com/en/Pokemon-Champions-Launches-April-8-on-Nintendo-Switch — launch + VGC debut
4. https://www.nintendo.com/us/whatsnew/get-battling-with-the-new-free-to-start-game-pokemon-champions/ — free-to-start, modes
5. https://news.pokemon-home.com/en/page/884.html — Ranked Season M-9 / Regulation M-D
6. https://www.pokemon.com/us/news/pokemon-champions-balance-patch-update-december-2026 — balance patch
7. https://champions-news.pokemon-home.com/en/page/882.html — maintenance/v1.3 update notes
8. https://victoryroad.pro/champions-regulations — VGC rules, team rules, M-A→M-C
9. https://www.pokemon.com/static-assets/content-assets/cms2/pdf/play-pokemon/rules/play-pokemon-vgc-tournament-handbook-en.pdf — VGC Handbook §2.1, §2.2, §4
10. https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Champions — mechanics, IV=31, no level
11. https://bulbapedia.bulbagarden.net/wiki/Stat_point — 66/32, VP/Tickets, HOME conversion
12. https://bulbapedia.bulbagarden.net/wiki/List_of_moves_by_availability_in_Pok%C3%A9mon_Champions — ✔/✘ move list
13. https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-d.shtml — M-D dates + rulesets
14. https://www.serebii.net/pokemonchampions/rankedbattle/seasonm-9.shtml — Season M-9 rulesets
15. https://www.serebii.net/pokemonchampions/patch.shtml — movepool removals, PP changes
16. https://www.pokemon-zone.com/champions/regulations/m-d/ — M-D moves/items/Mega
17. https://www.pokemon-zone.com/champions/guides/rules-and-regulations — regulation timeline, singles/doubles rules
18. https://metavgc.com/regulations/regulationm-d — M-D dates, +24 Pokémon, +4 Mega, +8 items
19. https://www.operationsports.com/all-pokemon-in-pokemon-champions-full-list-and-how-to-get-them — M-C roster 231, 81 Mega forms
20. https://www.pokemon-france.com/en/guides/pokemon-champions/regulations — M-A/M-B/M-C detail
21. https://www.pokemon-france.com/en/guides/pokemon-champions/training — Stat Points/Alignment, VP costs
22. https://game8.co/games/Pokemon-Champions/archives/538682 — stat point system
23. https://game8.co/games/Pokemon-Champions/archives/589237 — modes, team selection
24. https://www.eurogamer.net/pokemon-champions-training — training/alignment
25. https://vandal.elespanol.com/en/pokemon-champions/pokemon-champions-how-to-train-pokemon-and-change-their-stats.html — 5 VP/point, 66/32
26. https://www.smogon.com/dex/champions/formats/vgc26-regulation-m-b — Smogon Champions format rules
27. https://championsbattledata.com/api_guide — battle data API
28. https://champs.pokedb.tokyo/guide/opendata — ranked top-team open data
29. https://poke.itlibra.com/en/opendata — usage CSV/JSON
30. https://github.com/otterlyclueless/pokemon-champions-data — CC BY 4.0 dataset
31. https://github.com/pokepc/dataset — Pokémon dataset incl. Champions set
32. https://github.com/projectpokemon/champout — data dumps (MIT)
33. https://github.com/PokeAPI/pokeapi/issues/1484 — PokéAPI Champions support
