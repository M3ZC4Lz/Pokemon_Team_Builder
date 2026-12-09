# STEP 3 — Team service layer (create / save / duplicate / import / export)

`src/teams/service.ts` — จัดการทีมโดยไม่ต้องมี UI ทุกฟังก์ชันคืนค่า typed และเรียกผ่าน transaction

## 1. กฎ "บันทึกเป็นทีมแข่ง"

`saveTeam(teamId, input, { asCompetition: true })` และ `createTeam(input, { asCompetition: true })`
จะเรียก `validate_team()` **ใน transaction เดียวกันก่อน commit** และปฏิเสธด้วย `TEAM_NOT_READY` เมื่อ:

1. จำนวน slot ไม่ครบ 6 — ทีมร่างยังไม่ใช่ทีมแข่ง
2. `validate_team()` คืน finding ระดับ `CRITICAL` อย่างน้อย 1 รายการ

ผ่านแล้วจะตั้ง `team.is_competition = true` (migration `008`)

- บันทึกแบบปกติ (`asCompetition` ไม่ระบุ/false) = ทีมร่าง → `is_competition = false` เสมอ
  (แก้ทีมแข่งแล้วต้องตรวจ/ยืนยันใหม่ก่อนส่งแข่ง)
- `checkCompetitionReady(teamId)` ตรวจโดยไม่แก้ข้อมูล — คืน `{ ok, findings, slots }`
- finding ระดับ `WARN` (เช่น `ITEM_SNAPSHOT_MISSING` เพราะ M-D ยังไม่มี item snapshot) **ไม่** บล็อกการบันทึก

## 2. API

| ฟังก์ชัน | ทำอะไร |
|---|---|
| `createTeam(input, opts?)` | สร้างทีม + slots ใน transaction เดียว |
| `saveTeam(teamId, input, opts?)` | แทนที่ slot ทั้งหมดแบบ atomic (`delete` + insert ใหม่), ตั้ง `updated_at` |
| `getTeam(teamId)` | อ่านทีม + slots + moves (เรียงตาม `move_slot`) |
| `duplicateTeam(teamId, newName?)` | สำเนาเป็น **ทีมร่าง** (`is_competition = false`) ชื่อ default `<name> (copy)` |
| `exportTeam(teamId)` / `exportTeamToJson(team)` | แปลงเป็น payload สำหรับ export |
| `parseTeamExport(raw)` | ตรวจรูปร่าง payload (ไม่แตะ DB) |
| `importTeam(raw, { name?, asCompetition? })` | ตรวจ payload แล้วสร้างทีมใหม่ |
| `checkCompetitionReady(teamId)` | ตรวจว่าบันทึกเป็นทีมแข่งได้ไหม |

### Input

```ts
{
  name: string,
  formatId?: string | null,        // 'SINGLE' | 'DOUBLE' | 'VGC'
  regulationId?: string | null,    // 'M-A'..'M-D'
  notes?: string | null,
  slots?: [{
    slot?: number,                 // default = ลำดับใน array
    formId: string,                // บังคับ
    abilityId?, itemId?, statAlignmentId?, megaFormId?: string | null,
    sp?: { hp, atk, def, spa, spd, spe },   // default 0 ทุกค่า; DB ตรวจผลรวม ≤ 66
    moves?: string[]               // สูงสุด 4, move_slot = ลำดับใน array
  }]
}
```

- `species_dex_number` เติมจาก `pokemon_form` อัตโนมัติ (ไม่ให้ผู้ใช้ส่งมา จึงไม่มี `SLOT_SPECIES_MISMATCH` จาก input ปกติ)
- move ที่ผิด learnset ถูกปฏิเสธโดย trigger `005` → service ห่อเป็น `DB_REJECTED`

## 3. Export format (`schemaVersion: 1`)

```json
{
  "schemaVersion": 1,
  "name": "Rain Balance",
  "formatId": "DOUBLE",
  "regulationId": "M-D",
  "slots": [
    {
      "slot": 1,
      "formId": "0326-01",
      "abilityId": "drizzle",
      "itemId": null,
      "statAlignmentId": "modest",
      "megaFormId": null,
      "sp": { "hp": 0, "atk": 0, "def": 0, "spa": 32, "spd": 0, "spe": 32 },
      "moves": ["ally-switch", "surf"]
    }
  ]
}
```

- export เก็บเฉพาะ id (ชื่อเกมเปลี่ยนได้ แต่ id คงที่) — ไม่มี `sourceTeamId`/timestamp เพื่อให้ payload เทียบกันได้ตรง ๆ
- `parseTeamExport` ปฏิเสธ `schemaVersion` อื่น, `name` ว่าง, `slots` ไม่ใช่ array, `formId` ไม่ใช่ string

## 4. Error codes (`TeamServiceError.code`)

| code | เมื่อไร |
|---|---|
| `TEAM_NOT_FOUND` | team id ไม่มีในฐานข้อมูล |
| `TEAM_NOT_READY` | บันทึกเป็นทีมแข่งแต่ slot ไม่ครบ 6 หรือมี CRITICAL (`details.findings` มีรายละเอียด) |
| `TOO_MANY_SLOTS` | slots > 6 |
| `TOO_MANY_MOVES` | move ต่อ slot > 4 |
| `INVALID_SLOT_NUMBER` / `DUPLICATE_SLOT_NUMBER` | slot นอก 1..6 หรือซ้ำ |
| `UNKNOWN_FORM` | `formId` ไม่มีใน `pokemon_form` |
| `INVALID_EXPORT` | payload import ผิดรูปร่าง |
| `DB_REJECTED` | constraint/trigger ของ DB ปฏิเสธ (species ซ้ำ, item ซ้ำ, move ไม่อยู่ learnset, sp รวม > 66, FK) — `details.pgCode` = SQLSTATE |

## 5. Test

```bash
bun scripts/test-team-service.ts
```

ทดสอบกับ Postgres จริง 35 เงื่อนไข: create draft, ปฏิเสธทีมแข่งที่ slot ไม่ครบ,
บันทึกทีมแข่งสำเร็จ (6 slot, ไม่มี CRITICAL), duplicate เป็นร่าง, export → import รอบเดียวได้ข้อมูลเดิม,
payload ผิดรูปแบบ, เกิน slot/move, form ไม่รู้จัก, DB ปฏิเสธ species ซ้ำ/move นอก learnset, team ไม่มีจริง
— ลบทีมทดสอบ (`svc-test%`) ทิ้งตอนจบ

## 6. ข้อจำกัด

- ยังไม่มี UI และยังไม่มี REST/HTTP layer — service พร้อมให้ UI เรียก
- `duplicateTeam` ตั้ง `is_competition = false` เสมอ (สำเนาต้องตรวจใหม่)
- `importTeam` ไม่ตรวจว่า regulation/format ของ payload ยังมีผลบังคับใช้อยู่ — ตรวจตอนบันทึกเป็นทีมแข่ง
- M-D ยังไม่มี `regulation_item` → ทีมแข่งที่มี item ได้ `ITEM_SNAPSHOT_MISSING` (WARN) แต่ไม่ถูกบล็อก
