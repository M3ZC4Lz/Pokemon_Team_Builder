# แผนขั้นตอนเดียว: เติม roster / item / learnset ของ Champions (M-D) ให้ครบ

> **สถานะ: ทำเสร็จแล้ว 2026-12-08** — script `scripts/import-champions-roster.py`, seed `026`,
> gate ผ่านทั้งหมด. ผลลัพธ์: form 351 (mega 86), species 250, ability +175, move +169, item +9,
> `form_learnset` 22,282, `regulation_form` M-D 351, `regulation_item` M-D 57, `regulation_ability` 212,
> `regulation_move` 517. ค่าขัดแย้ง 1 รายการ (Whirlwind type: DB flying vs Serebii normal) เปิดเป็น `sync_issue`.
> ข้อจำกัด: mega 82 ตัวไม่มี base stats/ability (หน้า dex ไม่มีข้อมูลของ Mega), learnset ของ Mega สืบทอดจาก base

เป้าหมาย: ภายในรอบเดียว (สั่งครั้งเดียว รอ ~10 นาที) ได้ข้อมูลครบชุดจาก Serebii โดยไม่ทับค่าที่ VERIFIED อยู่แล้ว
และปิดทุก gate เดิม (`db-check`, trigger learnset, `validate_team`, team service)

## 0. ข้อเท็จจริงที่ตรวจแล้ว (2026-12-08)

| แหล่ง | ให้อะไร | หมายเหตุ |
|---|---|---|
| `serebii.net/pokemonchampions/pokemon.shtml` | roster 355 ช่อง (sprite) — base + form + mega | โครงถูก parse ได้: ชื่อจาก `<a href="/pokedex-champions/<slug>/">`, type จาก `type/<t>.gif`, mega จาก sprite `<dex>-m.png` |
| `.../rankedbattle/regulationm-d.shtml` | หัวข้อ `Regular Roster`, `Newly Useable Pokémon`, `Newly Added Items` | M-D เพิ่ม 3 mon + 2 mega + 12 item |
| `.../rankedbattle/regulationm-c.shtml` | delta ของ M-C | ใช้สร้าง snapshot M-C ย้อนหลัง |
| `champdex.com/dex` (secondary) | 373 mons / 85 megas "Reg M-D" | ใช้เป็นตัวตรวจผล ไม่ใช่แหล่งหลัก |

สภาพปัจจุบันของเรา: `pokemon_form` 28 (M-D), `regulation_form` 28, `regulation_item` M-D = 0, learnset 1,647 row / 28 form

## 1. Pipeline (ไฟล์เดียว: `scripts/import-champions-roster.py`)

ทุก stage เขียน staging JSON ที่ `/tmp/champ/*.json` ก่อน แล้วค่อย emit SQL ครั้งเดียว → ถ้าพังกลางทางไม่ทิ้ง DB ครึ่ง ๆ กลาง ๆ

| Stage | ทำอะไร | ผลลัพธ์ |
|---|---|---|
| S0 | preflight: `db-local.sh status`, บันทึก counts เดิมลง `docs`/log | baseline |
| S1 | fetch 4 หน้า (roster + reg M-A..M-D) cache 24 ชม. | HTML |
| S2 | parse roster → `{dex, slug, name_en, is_mega, base_slug, type1, type2}` | `roster.json` (~355) |
| S3 | diff กับ DB: form ใหม่ / ชื่อเปลี่ยน / type ไม่ตรง | `roster-diff.json` |
| S4 | ดึงหน้า Pokédex ต่อ slug (~355 หน้า, 1 req/1s, retry 2) → Standard Moves + abilities + base stats | `dex-<slug>.json` |
| S5 | สร้าง entity ใหม่: `species`, `pokemon_form` (id `{dex:04}-{nn}`), `ability`, `move` ที่ยังไม่มี (stub) | `entities.json` |
| S6 | snapshot: `regulation_form` M-D = roster, `regulation_item` M-D = item M-C 48 + 12 ใหม่, M-C = M-D ลบ delta | `snapshot.json` |
| S7 | emit `db/seeds/026_champions_roster_m_d.sql` (+ provenance + sync_issue) | seed ไฟล์เดียว |
| S8 | apply + รัน gate ทั้งหมด | ผลตรวจ |

## 2. กติกาข้อมูล (ล็อกไว้ก่อนรัน)

- source ใหม่: `serebii-roster-champions` (priority 2, terms_ok false) และ `serebii-pokedex-champions` สำหรับหน้า dex
- **ห้ามทับค่าที่ VERIFIED เดิม**: ถ้า slug ตรงกับ 28 form ที่มีอยู่ → UPDATE เฉพาะ field ที่ว่าง/null, field ที่มีค่าแล้วต่างจากแหล่ง → เขียน `sync_issue` (NEEDS_VERIFICATION) ไม่แก้ค่า
- ทุก entity ใหม่ = `PROPOSED`; `regulation_form` / `regulation_item` = `PROPOSED`
- item: เก็บ id/name_en/acquisition/vp_price เท่านั้น **ไม่เก็บ description** (ข้อความแหล่ง)
- move ที่ไม่รู้จัก: สร้าง stub `move` (id/name_en/type ถ้าหน้าระบุได้) เป็น `PROPOSED` ไม่เดา power/accuracy
- `mega_allowed` อยู่ที่ base form (ตามที่แก้ migration 007)
- ไม่แตะ `is_competition` ของทีมใด ๆ; ไม่มีข้อมูลทีมใน DB อยู่แล้ว

## 3. Gates (ต้องผ่านทั้งหมดก่อนนับว่าเสร็จ)

1. `bun scripts/db-check.mjs` — migration 001–008 + seed 001–026 apply ครบ
2. `bun scripts/test-team-validation.ts` — 27/27
3. `bun scripts/test-team-service.ts` — 35/35
4. `select count(*) from v_team_slot_move_violation` = 0
5. `v_regulation_snapshot_coverage`: M-D form_rows = จำนวน roster, item_rows = 60, move_rows/ability_rows เท่าเดิม (324/37) หรือมากกว่าเฉพาะที่ยืนยัน
6. `v_regulation_roster_count`: M-D battle_forms = roster count
7. diff รายงาน: form ที่เพิ่ม/ขาด เทียบ 355 (Serebii) กับ 373 (champdex) — อธิบายส่วนต่างได้ (champdex นับ form แยกเช่น Tatsugiri 3 แบบ)

## 4. ความเสี่ยง + ทางถอย

- Serebii บล็อก/เปลี่ยนโครง → cache + retry; ถ้า fail ที่หน้าใด เขียน `INCOMPLETE` ลง log และ **ไม่ emit seed** (all-or-nothing)
- หน้า dex ถูกตัด (เคยเจอ 62 หน้า) → ถ้า Standard Moves ว่าง ให้คง learnset เดิมไว้และเปิด `sync_issue` ไม่ลบของเดิม
- seed เป็นไฟล์เดียว + `seed_migrations` → ถอยด้วย `delete from seed_migrations where filename='026...'` แล้วลบไฟล์
- ใช้เวลา ~10 นาที (355 req @1s) → รันแบบ BACKGROUND แล้ว poll log

## 5. คำสั่งเดียว

```bash
python -u scripts/import-champions-roster.py --emit db/seeds/026_champions_roster_m_d.sql --full
# แล้ว
bash scripts/db-migrate.sh && bash scripts/db-seed.sh && bun scripts/db-check.mjs \
  && bun scripts/test-team-validation.ts && bun scripts/test-team-service.ts
```

`--full` จำเป็นเพื่อให้ seed reproduce ได้จาก DB ว่าง: emit ทุก form/move/ability ด้วย
`insert ... on conflict do nothing` (ถ้าไม่ใส่ จะ emit เฉพาะส่วนที่ DB ยังขาด)

## 6. สิ่งที่ยังไม่ทำในรอบนี้ (ตั้งใจ)

- M-A / M-B snapshot (ไม่มี delta ที่ยืนยันได้ครบ) — ใช้ M-C/M-D ที่ parse ได้เท่านั้น
- usage / meta / common sets (เป็นข้อมูลของ Limitless/champdex ไม่ใช่ legality)
- ยกระดับ `PROPOSED` → `VERIFIED` สำหรับ roster: ต้องเทียบ 2 แหล่ง (Serebii + in-game/champdex) — ทำรอบถัดไป
