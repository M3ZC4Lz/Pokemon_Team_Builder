# STEP 3 — Team validation service layer

กฎที่ DB บังคับได้อยู่ที่ DB แล้ว (migration `005`). เอกสารนี้อธิบายส่วนที่เหลือ: กฎที่ขึ้นกับ
regulation / format / availability ซึ่งตรวจด้วย `validate_team(team_id)` (migration `007`)
แล้วให้ service layer ใน `src/validation/` แปลข้อความเป็น TH/EN และผูกป้าย `sync_issue`

## 1. หลักการ

- **กฎอยู่ที่เดียว**: finding ผลิตจาก SQL function เดียว (`validate_team`) — service layer ไม่มี if-else เรื่องกฎเกม
- **DB คืน code + detail (jsonb)** ไม่คืนข้อความ — การแปลภาษา (TH/EN) อยู่ที่ `src/validation/messages.ts`
- **แยก CRITICAL กับ WARN**: `CRITICAL` = ทีมผิดกฎจริง, `WARN` = ทีมยังร่างไม่ครบ หรือยังไม่มีข้อมูลพอจะตัดสิน
- `is_team_ok(team_id)` = ไม่มี finding ระดับ `CRITICAL`
- ค่า `PROPOSED` ในฐานข้อมูลยังห้ามใช้เป็นข้อเท็จจริง — ทุก entity ที่ทีมใช้จะถูกแนบ "ป้าย" จาก `sync_issue`

## 2. กฎที่ตรวจ (migration `007_validate_team.sql`)

| code | severity | กฎ | หมายเหตุ |
|---|---|---|---|
| `TEAM_NOT_FOUND` | CRITICAL | ไม่มี team id นี้ | |
| `REGULATION_UNSET` | WARN | `team.regulation_id` เป็น null | ตรวจกฎ regulation ไม่ได้ |
| `FORMAT_UNSET` | WARN | `team.format_id` เป็น null | ตรวจขนาดทีม/pick count ไม่ได้ |
| `REGULATION_SNAPSHOT_MISSING` | WARN | regulation ที่เลือกไม่มีแถวใน `regulation_form` | M-A/M-B/M-C ยังไม่มี roster snapshot |
| `ITEM_SNAPSHOT_MISSING` | WARN | regulation ที่เลือกไม่มีแถวใน `regulation_item` | M-D ไม่มี item snapshot (มีแต่ M-C) |
| `TEAM_SIZE_DRAFT` | WARN | จำนวน slot < `battle_rule.team_size_max` | ทีมร่างได้ |
| `FORM_NOT_IN_ROSTER` | CRITICAL | ฟอร์มใน slot ไม่อยู่ใน `regulation_form` ของ regulation นั้น | |
| `FORM_NOT_ELIGIBLE` | CRITICAL | `regulation_form.is_eligible = false` | |
| `SLOT_SPECIES_MISMATCH` | CRITICAL | `team_slot.species_dex_number` ไม่ตรงกับ `pokemon_form` | |
| `MEGA_NOT_ALLOWED` | CRITICAL | ถือ Mega แต่ `regulation_form.mega_allowed` ของ **base form** เป็น false | `mega_allowed` อยู่ที่แถวของ base form ไม่ใช่ mega form |
| `MEGA_FORM_NOT_IN_ROSTER` | CRITICAL | mega form ไม่อยู่ใน roster ของ regulation | |
| `MEGA_BASE_MISMATCH` | CRITICAL | `mega_form_id` ไม่ใช่ Mega ของ `form_id` | |
| `MOVE_UNAVAILABLE` | CRITICAL | `move_availability.is_usable = false` | |
| `MOVE_AVAILABILITY_UNKNOWN` | WARN | ไม่มีแถวใน `move_availability` | |
| `MOVE_NOT_LEGAL_IN_REGULATION` | CRITICAL | ไม่มี `regulation_move.is_legal` | ข้ามเมื่อ regulation ยังไม่มี snapshot move |
| `SLOT_NO_MOVES` | WARN | slot ยังไม่มี move | |
| `ABILITY_NOT_ON_FORM` | CRITICAL | ability ไม่อยู่ใน `form_ability` ของฟอร์ม | |
| `ABILITY_NOT_LEGAL_IN_REGULATION` | CRITICAL | ไม่มี `regulation_ability.is_legal` | ข้ามเมื่อยังไม่มี snapshot ability |
| `ITEM_NOT_LEGAL_IN_REGULATION` | CRITICAL | ไม่มี `regulation_item.is_legal` | ข้ามเมื่อยังไม่มี snapshot item (ดู `ITEM_SNAPSHOT_MISSING`) |

กฎที่ DB บังคับอยู่แล้วและ **ไม่** ตรวจซ้ำในฟังก์ชัน: move ไม่อยู่ใน `form_learnset` (trigger `005`),
move ซ้ำใน slot, item ซ้ำในทีม, species ซ้ำในทีม, stat point รวม > 66, `mega_form_id = form_id`

> หมายเหตุ: บาง arm ผลิตได้ 2 code จากเงื่อนไขที่ต่างกันเล็กน้อย (form: ไม่อยู่ roster / ถูกห้าม,
mega: ไม่อยู่ roster / ไม่อนุญาต, move: ไม่มีข้อมูล / ใช้ไม่ได้, ability: ไม่ใช่ของฟอร์ม / ไม่ legal)
> — ใช้ `case` เลือก code แทนการแยก arm ที่ต้องสแกนตารางเดิมซ้ำ

## 3. ป้ายข้อมูลที่ยังไม่ยืนยัน (`team_sync_badges`)

`team_sync_badges(team_id)` คืนเฉพาะ issue ของ entity ที่ทีมนี้ **อ้างถึงจริง**:

| scope | entity_kind | ที่มา |
|---|---|---|
| `team` | `training_cost` | patch ของ regulation ที่ทีมใช้ (`<version>/<kind>`) |
| `slot` | `pokemon_form`, `ability`, `item` | ฟอร์ม/ability/item ของ slot |
| `slot` | `regulation_ability`, `regulation_item` | `<regulation>/<id>` |
| `move` | `move`, `regulation_move` | move ของ slot |
| `move` | `move_version_data` | `<move>@<version>` ตาม patch ของ regulation |

ป้ายเป็นข้อมูล ไม่ใช่ error — ใช้แสดงว่า "ค่าที่เห็นอาจเป็น PROPOSED" เช่น `move.target` ยังไม่ยืนยัน

## 4. API (TypeScript / Bun)

`src/db.ts` — `Bun.sql` connection (default `127.0.0.1:55432`, db/user `champs`, override ด้วย `PGHOST`/`PGPORT`/`PGUSER`/`PGPASSWORD`/`PGDATABASE`)

`src/validation/team.ts`

```ts
validateTeam(teamId, { lang: 'th' | 'en', client? }): Promise<{
  teamId, ok, findings: Finding[], badges: Badge[], summary: { critical, warn, info }
}>
isTeamOk(teamId, client?): Promise<boolean>
teamBadges(teamId, client?)
```

`client` รับ transaction ได้ (ใช้ใน test ที่ rollback ทั้งหมด)

## 5. CLI

```bash
bun scripts/validate-team.ts <team-id>                 # ภาษาไทย
bun scripts/validate-team.ts <team-id> --lang=en       # อังกฤษ
bun scripts/validate-team.ts <team-id> --json          # JSON สำหรับ API/UI
```

- exit `0` = ไม่มี CRITICAL, exit `1` = ทีมผิดกฎ, exit `2` = ใช้คำสั่งผิด

## 6. Test

```bash
bun scripts/test-team-validation.ts
```

สร้างทีมจริงใน transaction แล้ว rollback — ตรวจ 27 เงื่อนไข: ทีมปกติ, ป้าย `move`/`move_version_data`
ของ move ที่ทีมใช้ (และไม่มีป้ายของ move ที่ไม่ได้ใช้), mega ผิด,
regulation ไม่มี snapshot, move ไม่อยู่ regulation, move ใช้ไม่ได้, ability ไม่ใช่ของฟอร์ม,
item ไม่ legal, ฟอร์มถูกห้าม, ไม่ได้เลือก regulation/format, team ไม่มีจริง,
ป้าย `sync_issue` และการแปล 2 ภาษา

## 7. ข้อจำกัด

- M-A/M-B/M-C ยังไม่มี `regulation_form` → ตรวจ roster/move/ability/item ของ regulation เหล่านั้นไม่ได้ (`REGULATION_SNAPSHOT_MISSING`)
- M-D ยังไม่มี `regulation_item` → item ตรวจไม่ได้ (`ITEM_SNAPSHOT_MISSING`)
- `regulation_move` / `regulation_ability` เป็นค่าที่ derive มา (`PROPOSED`) — finding จึงบอกได้แค่ว่า "ไม่อยู่ใน snapshot ที่มี"
- ยังไม่มี UI — service layer พร้อมให้ Step 3 UI เรียก
