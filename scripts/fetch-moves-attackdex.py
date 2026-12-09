#!/usr/bin/env python3
"""seed move ที่ยังไม่มีในตาราง move จากหน้า Attackdex Champions ของ Serebii

ที่มา: https://www.serebii.net/attackdex-champions/<slug>.shtml
หน้าเดียวกันมีทั้ง Name / Type / Category / Power / Accuracy / PP / Effect Rate /
Crit Rate / Speed Priority / Target / flags ("Physical Contact", "Sound-Type", ...)

- รายชื่อ move ที่ต้องมี มาจากหน้า Pokédex Champions ของ 24 species (`Standard Moves`)
- ค่าตัวเลข/flags ดึงจากหน้า Attackdex (แหล่งเดียวกับที่ผู้ใช้ขอ)
- ผลลัพธ์: db/seeds/021_moves_attackdex.sql + db/seeds/022_learnsets_full.sql
"""

import html as html_lib
import json
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://www.serebii.net/attackdex-champions/{}.shtml"
UA = {"User-Agent": "Mozilla/5.0 (compatible; champs-team-builder/0.1)"}
VERSION = "1.3.0"
RETRIEVED = "2026-12-04T00:00:00Z"
SOURCE = "serebii-attackdex-champions"

CATEGORY_MAP = {"physical": "PHYSICAL", "special": "SPECIAL", "other": "STATUS"}

FLAG_MAP = {
    "physical contact": "contact",
    "sound-type": "sound",
    "punch move": "punching",
    "bullet-type": "bullet",
    "wind move": "wind",
    "slicing move": "slicing",
    "biting move": "biting",
    "powder move": "powder",
}

def norm_target(raw):
    """ข้อความ target -> token ASCII ตัวพิมพ์ใหญ่ (เช่น OPPONENTS_SIDE)"""
    s = (raw or "").strip().upper()
    s = (s.replace("É", "E").replace("é", "E")
          .replace("'", "").replace("’", ""))
    return re.sub(r"[^A-Z0-9]+", "_", s).strip("_") or None

# slug ของหน้า Pokédex Serebii -> form ใน DB
SPECIES_FORMS = {
    "grumpig": "0326-01", "flygon": "0330-01", "zangoose": "0335-01",
    "seviper": "0336-01", "kecleon": "0352-01", "regirock": "0377-01",
    "regice": "0378-01", "registeel": "0379-01", "latias": "0380-01",
    "latios": "0381-01", "porygon-z": "0474-01", "heatran": "0485-01",
    "regigigas": "0486-01", "cryogonal": "0615-01", "cobalion": "0638-01",
    "terrakion": "0639-01", "virizion": "0640-01", "greninja": "0658-02",
    "regieleki": "0894-01", "regidrago": "0895-01", "grafaiai": "0945-01",
    "flamigo": "0973-01", "dondozo": "0977-01", "tatsugiri": "0978-01",
}

MEGA_PAIRS = [
    ("0380-02", "0380-01"), ("0381-02", "0381-01"),
    ("0485-02", "0485-01"), ("0978-02", "0978-01"),
]


def fetch(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8", "replace")


def cell_text(html):
    """ข้อความใน cell: ตัด comment + tag แล้วยุบช่องว่าง"""
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    html = re.sub(r"<[^>]+>", " ", html)
    return re.sub(r"\s+", " ", html_lib.unescape(html)).strip()


def int_or_none(raw):
    if raw is None:
        return None
    m = re.search(r"\d+", raw)
    return int(m.group()) if m else None


def parse_rows(table_html):
    """แยก <table> เป็น row -> list ของ (attrs, ข้อความ, inner html)"""
    rows = []
    for chunk in re.split(r"<tr[^>]*>", table_html)[1:]:
        cells = []
        for _tag, attrs, inner in re.findall(r"<t([dh])([^>]*)>(.*?)</t[dh]>", chunk, re.S):
            cells.append((attrs, cell_text(inner), inner))
        if cells:
            rows.append(cells)
    return rows


def move_tables(html):
    """เฉพาะ <table> ของรายละเอียด move และตาราง flags"""
    chunks = []
    pos = 0
    while True:
        end = html.find("</table>", pos)
        if end < 0:
            break
        chunk = html[pos:end + len("</table>")]
        if "fooevo" in chunk and any(
            k in chunk for k in ("Attack Name", "Physical Contact", "Slicing Move", "Metronome")
        ):
            chunks.append(chunk)
        pos = end + len("</table>")
    return chunks


def parse_move(html, slug, label):
    """อ่านค่าจากหน้า Attackdex Champions หนึ่งหน้า"""
    out = {}
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    rows = [row for chunk in move_tables(html) for row in parse_rows(chunk)]
    if not rows:
        return out

    def find_cell(text):
        """(row, col) ของ cell ที่มีข้อความตรงกับ label แบบ contains"""
        needle = text.lower()
        for ri, cells in enumerate(rows):
            for ci, (_attrs, cell, _inner) in enumerate(cells):
                if needle in cell.lower():
                    return ri, ci
        return None, None

    def below_label(text):
        """ค่าใต้ label ในคอลัมน์เดียวกัน (row ถัดไป)"""
        ri, ci = find_cell(text)
        if ri is None or ri + 1 >= len(rows):
            return None
        nxt = rows[ri + 1]
        return cell_text(nxt[ci][2]) if ci < len(nxt) else None

    # row หัวตาราง (Attack Name / Battle Type / Category) -> row ค่าถัดไป
    hi, _ = find_cell("Attack Name")
    values = rows[hi + 1] if hi is not None and hi + 1 < len(rows) else []

    name = label
    type_id = None
    category = None
    if values:
        raw = re.sub(r"<br\s*/?>", "\n", values[0][2], flags=re.I)
        lines = [ln.strip() for ln in re.sub(r"<[^>]+>", " ", html_lib.unescape(raw)).split("\n") if ln.strip()]
        name = lines[0] if lines else label
        if len(values) > 1:
            m = re.search(r"attackdex-champions/([a-z]+)\.shtml", values[1][2])
            type_id = m.group(1) if m else None
        if len(values) > 2:
            m = re.search(r"attackdex-champions/([a-z]+)\.shtml", values[2][2])
            category = CATEGORY_MAP.get(m.group(1) if m else "")
    out["name_en"] = name
    out["type_id"] = type_id
    out["category"] = category

    out["pp"] = int_or_none(below_label("Power Points"))
    out["power"] = int_or_none(below_label("Base Power"))
    if out["category"] == "STATUS":
        # STATUS move ไม่มี base power ในข้อมูลเดิม (column เป็น null)
        out["power"] = None
    out["accuracy"] = int_or_none(below_label("Accuracy"))

    pri = below_label("Speed Priority")
    out["priority"] = int(pri) if pri and re.match(r"[+-]?\d+$", pri.strip()) else 0

    crit = below_label("Base Critical Hit Rate")
    crit_pct = float(crit.strip().rstrip("%")) if crit and re.search(r"\d", crit) else 4.17
    out["crit_stage"] = 0 if crit_pct < 8 else (1 if crit_pct < 40 else 2)

    out["secondary_chance"] = int_or_none(below_label("Effect Rate:"))

    out["target"] = norm_target(below_label("Pokémon Hit in Battle"))

    flags = []
    for ri, cells in enumerate(rows[:-1]):
        nxt = rows[ri + 1]
        for ci, (_attrs, text, _inner) in enumerate(cells):
            key = text.split(" - ")[0].strip().split("Details")[0].strip().lower()
            if not key or ci >= len(nxt):
                continue
            for name_prefix, flag in FLAG_MAP.items():
                if key == name_prefix or key.startswith(name_prefix):
                    if nxt[ci][1].strip().lower() == "yes":
                        flags.append(flag)
                    break
    out["flags"] = sorted(set(flags))

    out["effect"] = None
    return out


def kebab(name):
    s = name.strip().lower().replace("'", "").replace(".", "").replace(":", "")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def sql_array(values):
    return "array[" + ", ".join("'%s'" % v for v in values) + "]::text[]"


def main():
    per = json.loads((ROOT / ".tmp-permoves.json").read_text(encoding="utf-8"))
    existing = set(sys.argv[1:])

    move_rows = []
    form_moves = []  # (form_id, move_id)
    seen = {}

    for species, moves in per.items():
        form_id = SPECIES_FORMS.get(species)
        if not form_id:
            print("skip unknown species", species)
            continue
        for slug, label in moves:
            move_id = kebab(label)
            form_moves.append((form_id, move_id))
            if move_id in existing or move_id in seen:
                continue
            seen[move_id] = slug

    for mid, slug in sorted(seen.items()):
        url = BASE.format(slug)
        try:
            data = parse_move(fetch(url), slug, mid)
        except Exception as e:  # noqa: BLE001
            print("FAIL", mid, repr(e))
            continue
        if not data.get("category") or not data.get("type_id"):
            print("INCOMPLETE", mid, data.get("category"), data.get("type_id"))
        move_rows.append((mid, data))
        print(f"{mid:<26} {str(data['type_id']):<8} {str(data['category']):<8} "
              f"pow={data['power']} acc={data['accuracy']} pp={data['pp']} "
              f"pri={data['priority']} sec={data['secondary_chance']} "
              f"flags={','.join(data['flags']) or '-'}")
        time.sleep(0.25)

    # ---- seed 021: move + move_version_data + move_availability + provenance
    out = [
        "-- move ที่ยังไม่มีในตาราง — ดึงจากหน้า Attackdex Champions ของ Serebii",
        "-- ที่มา: https://www.serebii.net/attackdex-champions/<slug>.shtml",
        "-- (Name / Type / Category / Power / Accuracy / PP / Effect Rate / Crit Rate /",
        "--  Speed Priority / Target / flags)",
        "-- `effect` ไม่ได้เก็บใน seed นี้ (ไม่คัดลอกข้อความจากแหล่งโดยตรง)",
        "",
        "insert into source (id, name, url, license, priority, terms_ok, notes) values",
        "  ('serebii-attackdex-champions', 'Serebii Attackdex — Pokémon Champions (moves)',",
        "   'https://www.serebii.net/attackdex-champions/', null, 2, false,",
        "   'หน้า move รายตัว: Name/Type/Category/Power/Accuracy/PP/Effect Rate/Crit/Priority/Target/flags')",
        "on conflict (id) do nothing;",
        "",
    ]

    ids = list(move_rows)

    out.append("insert into move (id, name_en, type_id, category, target, flags) values")
    vals = []
    for mid, d in ids:
        vals.append("  ('%s', '%s', '%s', '%s', %s, %s)" % (
            mid, d["name_en"].replace("'", "''"), d["type_id"], d["category"],
            "null" if not d["target"] else "'%s'" % d["target"].replace("'", "''"),
            sql_array(d["flags"]) if d["flags"] else "'{}'::text[]"))
    out.append(",\n".join(vals))
    out += ["on conflict (id) do nothing;", ""]

    out.append("insert into move_version_data (move_id, game_version_id, power, accuracy, pp,")
    out.append("  priority, secondary_chance, flags, crit_stage, status, source_id, last_verified_at) values")
    vals = []
    for mid, d in ids:
        vals.append("  ('%s', '%s', %s, %s, %s, %d, %s, %s, %d, 'VERIFIED', '%s', '%s')" % (
            mid, VERSION,
            "null" if d["power"] is None else d["power"],
            "null" if d["accuracy"] is None else d["accuracy"],
            "null" if d["pp"] is None else d["pp"],
            d["priority"],
            "null" if d["secondary_chance"] is None else d["secondary_chance"],
            sql_array(d["flags"]) if d["flags"] else "'{}'::text[]",
            d["crit_stage"], SOURCE, RETRIEVED))
    out.append(",\n".join(vals))
    out += ["on conflict (move_id, game_version_id) do nothing;", ""]

    out.append("insert into move_availability (move_id, is_usable, data_version, source_id, last_verified_at)")
    out.append("select id, true, '%s', '%s', '%s' from move where id in (%s)" % (
        VERSION, SOURCE, RETRIEVED, ", ".join("'%s'" % mid for mid, _ in ids)))
    out += ["on conflict (move_id) do nothing;", ""]

    out.append("insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at) values")
    pvals = []
    for mid, _d in ids:
        for field, note in [
            ("name_en", "หน้า Attackdex: %s" % mid),
            ("type_id", "หน้า Attackdex: Battle Type"),
            ("category", "หน้า Attackdex: Category"),
            ("power", "หน้า Attackdex: Base Power"),
            ("accuracy", "หน้า Attackdex: Accuracy"),
            ("pp", "หน้า Attackdex: Power Points"),
            ("priority", "หน้า Attackdex: Speed Priority"),
            ("crit_stage", "หน้า Attackdex: Base Critical Hit Rate"),
            ("secondary_chance", "หน้า Attackdex: Effect Rate"),
            ("target", "หน้า Attackdex: Pokémon Hit in Battle"),
            ("flags", "หน้า Attackdex: Physical Contact/Sound-Type/Punch/Biting/Slicing/Bullet/Wind/Powder"),
        ]:
            pvals.append("  ('move', '%s', '%s', '%s', 'VERIFIED', '%s', '%s')" % (
                mid, field, SOURCE, note, RETRIEVED))
        pvals.append("  ('move_version_data', '%s@%s', 'power/accuracy/pp/priority/secondary_chance/flags/crit_stage', '%s', 'VERIFIED', 'หน้า Attackdex', '%s')" % (
            mid, VERSION, SOURCE, RETRIEVED))
        pvals.append("  ('move_availability', '%s', 'is_usable', '%s', 'VERIFIED', 'มีหน้าใน Attackdex Champions', '%s')" % (
            mid, SOURCE, RETRIEVED))
    out.append(",\n".join(pvals))
    out += ["on conflict (entity_kind, entity_id, field) do nothing;", ""]
    (ROOT / "db" / "seeds" / "021_moves_attackdex.sql").write_text("\n".join(out), encoding="utf-8")

    # ---- seed 022: form_learnset ครบทุก move ต่อ form
    rows = sorted(set(form_moves))
    for mega, base in MEGA_PAIRS:
        rows += [(mega, m) for f, m in rows if f == base]
    rows = sorted(set(rows))

    out = [
        "-- learnset เต็มต่อ form — จากตาราง Standard Moves ของหน้า Pokédex Champions",
        "-- (Serebii) + Mega ทั้ง 4 สืบทอดจากร่างปกติ",
        "",
        "insert into form_learnset (form_id, move_id, data_version, source_id, last_verified_at) values",
    ]
    out.append(",\n".join(
        "  ('%s', '%s', '%s', 'serebii-attackdex-learners', '%s')" % (f, m, VERSION, RETRIEVED)
        for f, m in rows))
    out += [
        "on conflict (form_id, move_id, data_version) do update",
        "  set source_id = excluded.source_id,",
        "      last_verified_at = excluded.last_verified_at;",
        "",
        "insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)",
        "select 'form_learnset', form_id || '/' || move_id, 'move_id', 'serebii-attackdex-learners',",
        "       'VERIFIED', 'ตาราง Standard Moves ในหน้า Pokédex Champions', '2026-12-04T00:00:00Z'",
        "from form_learnset",
        "on conflict (entity_kind, entity_id, field) do update",
        "  set source_id = excluded.source_id,",
        "      status = excluded.status,",
        "      notes = excluded.notes,",
        "      retrieved_at = excluded.retrieved_at;",
        "",
    ]
    (ROOT / "db" / "seeds" / "022_learnsets_full.sql").write_text("\n".join(out), encoding="utf-8")

    print(f"\nmoves seeded={len(ids)} learnset rows={len(rows)} forms={len({f for f, _ in rows})}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
