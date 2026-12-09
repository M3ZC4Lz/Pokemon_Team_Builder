# PLAN — Pokémon Champions AI Team Builder (Step-by-Step)

> เอกสารนี้คือแผนพัฒนาแบบเรียงลำดับขั้นตอน (rewritten from `Plan.txt`)
> เป้าหมาย: Web Application สำหรับจัดทีม Pokémon เฉพาะเกม **Pokémon Champions** พร้อม AI วิเคราะห์ทีม แนะนำ Pokémon / Held Item / Ability / Moveset และสร้างทีมให้ผู้ใช้

---

## Step 0 — กติกาพื้นฐานของโปรเจกต์ (ทำก่อนทุกอย่าง)

1. กำหนดขอบเขตเกม: รองรับ **เฉพาะ Pokémon Champions** เท่านั้น
   - Single Battle / Double Battle / Ranked Battle / Regulation Sets
   - Eligible Pokémon, Moves, Abilities, Held Items, Mega Evolution, Champions-specific Mechanics
2. ห้ามนำกฎจาก Scarlet/Violet, Sword/Shield, Showdown หรือ Smogon มาใช้ตรง ๆ
   - ใช้เป็นแหล่งอ้างอิงพื้นฐานได้ แต่ต้องตรวจสอบกับ Champions ก่อนทุกครั้ง
3. ออกแบบระบบให้รองรับ **Regulation ใหม่** ได้โดยไม่ต้องแก้โครงสร้างหลัก
4. รองรับ **2 ภาษา**: ไทย / English
   - Language Switcher
   - ชื่อ Pokémon ใช้ภาษาอังกฤษเป็นมาตรฐาน
   - Moves / Abilities / Items แสดงชื่ออังกฤษ + คำแปลไทย (ถ้ามี)
   - คำตอบ AI ต้องตอบได้ทั้งสองภาษา และข้อมูลเทคนิคต้องไม่เสียความหมาย

---

## Step 1 — Research (ห้ามเขียนโค้ดในขั้นนี้)

1. ศึกษา Pokémon Champions จากแหล่งหลัก
   - Official: champions.pokemon.com (main, gameplay, pokémon database)
   - Pokémon HOME News
2. ศึกษา Competitive Format และ Regulation ปัจจุบัน
   - Victory Road, Pokémon Zone, ViZukan, Pokechamp, Showdown Dex, Smogon (อ้างอิงรอง)
3. รวบรวมรายชื่อ Pokémon ที่ใช้ได้, Moves, Abilities, Items ที่ใช้ได้จริง
4. ตรวจสอบ Data Sources และ API ที่มีอยู่จริง (ห้ามสมมติว่าทุกเว็บมี API)
   - PokéAPI, Pokémon Database, Serebii, Bulbapedia, Showdown GitHub
5. ตรวจสอบ License และ Terms of Service ของทุกแหล่งข้อมูล
6. จัดทำเอกสาร Research แยกสถานะ:
   - `VERIFIED` — ยืนยันได้
   - `PROPOSED` — แนวทางที่เสนอ
   - `ASSUMPTION` — ข้อสมมติ
   - `NEEDS VERIFICATION` — ต้องตรวจสอบเพิ่ม
7. สรุปผลลัพธ์เป็นเอกสาร: Game Analysis, Format Analysis, Regulation Analysis, Availability DB, Moves/Abilities/Items Research, Data Source Reliability, API Availability, Data Collection Strategy

> ห้ามรายงานว่า "ศึกษาเสร็จแล้ว" หากยังไม่ได้ตรวจสอบจริง

---

## Step 2 — Database Design & Import

1. ออกแบบ Schema ครอบคลุม:
   - Pokemon, Pokemon Forms, Types, Base Stats
   - Abilities, Moves, Items, Nature, Stat Training
   - Regulations, Eligible Pokemon / Moves / Items / Abilities
   - Competitive Builds, Team Compositions, Competitive Roles
   - Matchup Data, Team Analysis, Source References, Data Version History
2. ทุกข้อมูลต้องมี metadata:
   - Source URL, Retrieved Date, Last Verified
   - Game Compatibility, Regulation Compatibility
   - Data Version, Verification Status
3. แยกข้อมูล **พื้นฐานของ Pokémon** ออกจากข้อมูลที่ **เปลี่ยนตาม Regulation**
4. Import ข้อมูล Pokémon → Moves → Abilities → Items → Regulation
5. ตรวจสอบความถูกต้องของข้อมูล (Data Validation) ทุกครั้งหลัง import

---

## Step 3 — Team Builder

1. สร้างทีมได้สูงสุด 6 ช่อง แต่ละช่องกำหนด:
   - Pokémon, Form, Ability, Nature, Held Item
   - Moves (สูงสุด 4), EV / Stat Distribution, IV (ถ้าระบบจริงรองรับ), Mega Evolution Eligibility
2. ระบบค้นหาและตัวกรอง:
   - Search Pokémon, Filter by Type / Ability / Role / Stats
3. การจัดการทีม:
   - Add / Remove / Swap Pokémon
   - Save Team, Duplicate Team
   - Import / Export Team
   - Team Comparison

---

## Step 4 — Competitive Analysis Engine (Rule-based)

1. วิเคราะห์พื้นฐาน:
   - Type Coverage, Shared Weakness, Defensive Coverage, Offensive Coverage
   - Speed Control, Physical/Special Balance, Support Distribution
   - Damage Distribution, Role Distribution, Team Synergy
   - Win Conditions, Move Coverage, Ability Synergy, Item Synergy
2. แยก Logic ตาม Format อย่างชัดเจน (ห้ามปนกัน):
   - **Double Battle**: Lead Combinations, Partner Synergy, Switching Strategy, Protect Synergy, Speed/Field/Weather Control, Positioning, Double Targeting, Defensive Switching, Win Condition Combinations
   - **Single Battle**: Defensive Core, Pivoting, Entry Hazard, Hazard Removal, Setup Sweeper, Wallbreaker, Revenge Killer, Stallbreaking, Endgame Strategy
3. ผลคำนวณเชิงกลไก (ตัวเลขที่ต้องการความแม่นยำ) ต้องคำนวณด้วย Rule Engine ไม่ใช่ให้ LLM เดา

---

## Step 5 — AI System (Hybrid)

1. ประกอบด้วย:
   - Structured Pokémon Database
   - Competitive Knowledge Base
   - Rule-based Analysis Engine
   - Recommendation Engine
   - Retrieval-Augmented Generation (RAG)
   - LLM Response Layer
2. Workflow:
   - User Input → Retrieve Pokémon Data → Validate Champions Compatibility → Check Regulation → Team Analysis Engine → Recommendation Engine → AI Explanation → User Feedback
3. AI ต้องไม่สร้าง Pokémon / Moves / Abilities / Items ที่ไม่มีอยู่จริง
4. แยกคำตอบเป็น: Verified Facts / Competitive Recommendations / Strategic Opinions / Unverified Information
5. ทุกคำแนะนำต้องมีเหตุผล และอ้างอิงแหล่งข้อมูลเมื่อมีข้อมูลรองรับ
6. ออกแบบให้เปลี่ยน LLM Provider ได้

---

## Step 6 — AI Features

1. **AI Pokémon Recommendation** — แนะนำโปเกมอนที่เหมาะกับทีม พร้อมเหตุผล (ทีมขาดอะไร, ควรเพิ่มตัวไหน, ตัวไหนช่วยปิดจุดอ่อน/เสริม Core)
2. **AI Held Item Advisor** — พิจารณา Pokémon, Ability, Moveset, Nature, Stat Distribution, Team Composition, Battle Format, Regulation → แสดง Recommended Item, Alternatives, Advantages, Disadvantages, Synergy Explanation และตรวจ Item Clause
3. **AI Ability Advisor** — พิจารณา Role, Team Synergy, Moveset, Partner Pokémon, Matchups, Regulation Restrictions
4. **AI Moveset Advisor** — วิเคราะห์ STAB, Coverage, Utility, Priority, Setup, Defensive Options, Synergy, Redundancy (ห้ามแนะนำ Move ที่ใช้ไม่ได้ใน Champions)
5. **AI Team Architect** (ฟีเจอร์สำคัญที่สุด) — สร้างทีมจากเงื่อนไข เช่น มี Pokémon ที่ต้องการ 1–2 ตัว, Core ที่กำหนด, รับมือ Meta, เน้น Offensive/Defensive/Balance/Weather/Synergy, Single หรือ Double → ต้องอธิบายบทบาททั้ง 6 ตัวและความสัมพันธ์ระหว่างสมาชิก

---

## Step 7 — UI / UX

1. ออกแบบหน้าจอหลัก:
   - Dashboard
   - Team Builder
   - Pokémon Database
   - AI Team Architect
   - AI Team Advisor
   - Competitive Analysis
   - Regulation Database
   - Saved Teams
   - Settings
2. Team Builder แสดง 6 ช่องพร้อมข้อมูลสำคัญ
3. Team Analysis แสดงกราฟ/ตารางจุดแข็ง จุดอ่อน และ Synergy
4. AI Advisor เป็น Chat Interface ที่อ่านทีมปัจจุบันและแนะนำการปรับปรุงได้
5. รองรับ Responsive Design และ Bilingual UI

---

## Step 8 — Technology Stack

- Frontend: React + TypeScript + Tailwind CSS
- Backend: Node.js + TypeScript + Express หรือ NestJS
- Database: PostgreSQL
- AI: LLM API + RAG + Rule-based Recommendation
- Infrastructure: Redis (ถ้าจำเป็น), Background Jobs, REST API, Automated Data Synchronization, Automated Testing

---

## Step 9 — Testing & Validation

1. Unit Tests
2. Integration Tests
3. AI Validation (ตรวจว่า AI ไม่ hallucinate ข้อมูล)
4. Competitive Accuracy Tests (เทียบผลวิเคราะห์กับข้อมูลจริง)
5. Security
6. Deployment

---

## Step 10 — Development Rules (ใช้ตลอดโปรเจกต์)

- ห้ามเริ่มเขียนโค้ดก่อนวางแผนเสร็จ
- ห้ามเดาข้อมูล Pokémon Champions
- ห้ามนำข้อมูลจากเกมอื่นมาใช้โดยไม่ตรวจสอบ
- ห้ามสมมติว่าเว็บไซต์ทุกแห่งมี API
- ต้องตรวจสอบ License และ Terms of Service
- ต้องมี Data Validation
- ต้องมี Regulation Versioning
- ต้องมี Source Attribution
- ต้องมี Error Handling
- ต้องมี Testing
- ต้องไม่ให้ AI คำนวณผลทางกลไกที่ต้องการความแม่นยำโดยตรง

---

## ภาพรวมลำดับการทำงาน (Roadmap)

| ลำดับ | Phase | ผลลัพธ์ |
|------|-------|---------|
| 1 | Research | เอกสารวิเคราะห์เกม / Format / Regulation / แหล่งข้อมูล |
| 2 | Database | Schema + ข้อมูล Pokémon, Moves, Abilities, Items, Regulation |
| 3 | Team Builder | สร้าง/บันทึก/นำเข้า-ส่งออกทีม |
| 4 | Analysis Engine | Type Coverage, Weakness, Role, Synergy แยกตาม Format |
| 5 | AI | Recommendation, Item/Ability/Moveset Advisor, Team Architect |
| 6 | UI/UX | Dashboard, Team Builder, Analysis, Bilingual Interface |
| 7 | Testing & Deployment | Unit / Integration / AI Validation / Security / Deploy |

---

## Definition of Done

- เว็บไซต์แม่นยำด้าน Competitive เฉพาะ Pokémon Champions
- วิเคราะห์ทีมได้ลึกและแยกตาม Battle Format
- แนะนำ Pokémon, Held Items, Abilities, Movesets พร้อมเหตุผล
- ช่วยผู้เล่นสร้างทีมที่มี Competitive Synergy จริง
- ทุกข้อมูลมี Source URL / Verification Status และ AI ไม่สร้างข้อมูลที่ไม่มีอยู่จริง
