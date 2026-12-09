// ข้อความของ finding/badge 2 ภาษา (TH/EN)
// DB คืน code + detail เท่านั้น — การแปลอยู่ที่ชั้นนี้ ไม่ใช่ใน SQL

export type Severity = 'CRITICAL' | 'WARN' | 'INFO';
export type Lang = 'th' | 'en';

export interface Message {
  severity: Severity;
  th: string;
  en: string;
}

export const MESSAGES: Record<string, Message> = {
  TEAM_NOT_FOUND: {
    severity: 'CRITICAL',
    th: 'ไม่พบทีมนี้ในฐานข้อมูล',
    en: 'Team not found',
  },
  REGULATION_UNSET: {
    severity: 'WARN',
    th: 'ทีมยังไม่ได้เลือก Regulation — ตรวจกฎระดับ regulation ไม่ได้',
    en: 'Team has no regulation set — regulation-level rules cannot be checked',
  },
  FORMAT_UNSET: {
    severity: 'WARN',
    th: 'ทีมยังไม่ได้เลือก Format — ตรวจขนาดทีมและ pick count ไม่ได้',
    en: 'Team has no format set — team size and pick count cannot be checked',
  },
  REGULATION_SNAPSHOT_MISSING: {
    severity: 'WARN',
    th: 'ยังไม่มี snapshot roster ของ regulation นี้ — ตรวจรายชื่อโปเกมอนไม่ได้',
    en: 'No roster snapshot for this regulation — Pokémon eligibility cannot be checked',
  },
  ITEM_SNAPSHOT_MISSING: {
    severity: 'WARN',
    th: 'ยังไม่มี snapshot item ของ regulation นี้ — ตรวจ item ที่ถือไม่ได้',
    en: 'No item snapshot for this regulation — held items cannot be checked',
  },
  TEAM_SIZE_DRAFT: {
    severity: 'WARN',
    th: 'ทีมยังมีช่องไม่ครบ 6 ช่อง (บันทึกเป็นทีมแข่งยังไม่ได้)',
    en: 'Team does not have all 6 slots yet (cannot be saved as a competition team)',
  },
  FORM_NOT_IN_ROSTER: {
    severity: 'CRITICAL',
    th: 'ฟอร์มนี้ไม่อยู่ใน roster ของ regulation ที่ทีมเลือก',
    en: 'This form is not in the selected regulation roster',
  },
  FORM_NOT_ELIGIBLE: {
    severity: 'CRITICAL',
    th: 'ฟอร์มนี้ถูกห้ามใช้ (is_eligible = false) ใน regulation นี้',
    en: 'This form is not eligible in this regulation',
  },
  SLOT_SPECIES_MISMATCH: {
    severity: 'CRITICAL',
    th: 'species ของ slot ไม่ตรงกับฟอร์มที่เลือก',
    en: 'Slot species does not match the selected form',
  },
  MEGA_NOT_ALLOWED: {
    severity: 'CRITICAL',
    th: 'regulation นี้ไม่อนุญาต Mega Evolution ของฟอร์มนี้',
    en: 'Mega Evolution of this form is not allowed in this regulation',
  },
  MEGA_FORM_NOT_IN_ROSTER: {
    severity: 'CRITICAL',
    th: 'Mega form นี้ไม่อยู่ใน roster ของ regulation ที่ทีมเลือก',
    en: 'This Mega form is not in the selected regulation roster',
  },
  MEGA_BASE_MISMATCH: {
    severity: 'CRITICAL',
    th: 'Mega form ที่เลือกไม่ใช่ Mega ของฟอร์มใน slot นี้',
    en: 'Selected Mega form is not the Mega of this slot form',
  },
  MOVE_UNAVAILABLE: {
    severity: 'CRITICAL',
    th: 'move นี้ใช้ไม่ได้ในเกมเวอร์ชันนี้ (is_usable = false)',
    en: 'This move is not usable in this game version',
  },
  MOVE_AVAILABILITY_UNKNOWN: {
    severity: 'WARN',
    th: 'ยังไม่มีข้อมูล availability ของ move นี้',
    en: 'Move availability is unknown for this move',
  },
  MOVE_NOT_LEGAL_IN_REGULATION: {
    severity: 'CRITICAL',
    th: 'move นี้ไม่ legal ใน regulation ที่ทีมเลือก',
    en: 'This move is not legal in the selected regulation',
  },
  SLOT_NO_MOVES: {
    severity: 'WARN',
    th: 'ช่องนี้ยังไม่ได้ใส่ move',
    en: 'This slot has no moves yet',
  },
  ABILITY_NOT_ON_FORM: {
    severity: 'CRITICAL',
    th: 'ability นี้ไม่ใช่ ability ของฟอร์มนี้',
    en: 'This ability does not belong to this form',
  },
  ABILITY_NOT_LEGAL_IN_REGULATION: {
    severity: 'CRITICAL',
    th: 'ability นี้ไม่ legal ใน regulation ที่ทีมเลือก',
    en: 'This ability is not legal in the selected regulation',
  },
  ITEM_NOT_LEGAL_IN_REGULATION: {
    severity: 'CRITICAL',
    th: 'item นี้ไม่ legal ใน regulation ที่ทีมเลือก',
    en: 'This item is not legal in the selected regulation',
  },
};

export function message(code: string, lang: Lang): string {
  const m = MESSAGES[code];
  if (!m) return code;
  return lang === 'th' ? m.th : m.en;
}

export function severityOf(code: string): Severity {
  return MESSAGES[code]?.severity ?? 'INFO';
}
