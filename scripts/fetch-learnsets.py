#!/usr/bin/env python3
"""ดึง learnset จาก Serebii Attackdex Champions (invert: move -> ผู้เรียน)

หน้า move แต่ละหน้าของ Serebii มีหัวข้อ "Pokémon That Learn <Move> as standard in
Pokémon Champions" ซึ่งเป็น HTML server-rendered → ใช้ curl/urllib อ่านได้ครบ
(ต่างจากหน้า Pokédex ที่ตาราง Standard Moves ยาวและถูกตัดตอนอ่านผ่าน extractor)

ผลลัพธ์: db/seeds/019_learnsets_serebii.sql + สรุปบน stdout
"""

import re
import sys
import time
import urllib.request
import urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "https://www.serebii.net/attackdex-champions/{}.shtml"
UA = "Mozilla/5.0 (compatible; champs-team-builder/0.1)"

# move id ใน DB -> slug ของ Serebii (ปกติคือ id ที่ตัดขีดออก)
MOVES = {
    "accelerock": "accelerock", "acid-armor": "acidarmor", "acid-spray": "acidspray",
    "acrobatics": "acrobatics", "ancient-power": "ancientpower",
    "baton-pass": "batonpass", "beat-up": "beatup", "beak-blast": "beakblast",
    "breaking-swipe": "breakingswipe", "charm": "charm",
    "chilly-reception": "chillyreception", "circle-throw": "circlethrow",
    "clanging-scales": "clangingscales", "corrosive-gas": "corrosivegas",
    "crabhammer": "crabhammer", "crush-claw": "crushclaw",
    "dragon-claw": "dragonclaw", "dragon-darts": "dragondarts",
    "dragon-tail": "dragontail", "draco-meteor": "dracometeor",
    "fairy-lock": "fairylock", "fire-lash": "firelash",
    "first-impression": "firstimpression", "flip-turn": "flipturn",
    "freeze-dry": "freeze-dry", "grav-apple": "gravapple", "growth": "growth",
    "guillotine": "guillotine", "heal-bell": "healbell",
    "healing-wish": "healingwish", "horn-drill": "horndrill",
    "infernal-parade": "infernalparade", "iron-defense": "irondefense",
    "last-respects": "lastrespects", "low-sweep": "lowsweep",
    "meteor-assault": "meteorassault", "nasty-plot": "nastyplot",
    "parting-shot": "partingshot", "perish-song": "perishsong",
    "power-swap": "powerswap", "psych-up": "psychup",
    "revival-blessing": "revivalblessing", "roar": "roar",
    "rock-blast": "rockblast", "rock-slide": "rockslide", "round": "round",
    "screech": "screech", "shed-tail": "shedtail", "sheer-cold": "sheercold",
    "slash": "slash", "soak": "soak", "string-shot": "stringshot",
    "struggle": "struggle", "swagger": "swagger", "tearful-look": "tearfullook",
    "teatime": "teatime", "teeter-dance": "teeterdance",
    "terrain-pulse": "terrainpulse", "trailblaze": "trailblaze",
    "u-turn": "u-turn", "volt-switch": "voltswitch", "whirlwind": "whirlwind",
}

# form ใน DB -> slug ผู้เรียนบน Serebii (mega ใช้ชื่อ -mega)
FORMS = {
    "0326-01": ["grumpig"],
    "0330-01": ["flygon"],
    "0335-01": ["zangoose"],
    "0336-01": ["seviper"],
    "0352-01": ["kecleon"],
    "0377-01": ["regirock"],
    "0378-01": ["regice"],
    "0379-01": ["registeel"],
    "0380-01": ["latias"],
    "0380-02": ["latias-mega"],
    "0381-01": ["latios"],
    "0381-02": ["latios-mega"],
    "0474-01": ["porygon-z"],
    "0485-01": ["heatran"],
    "0485-02": ["heatran-mega"],
    "0486-01": ["regigigas"],
    "0615-01": ["cryogonal"],
    "0638-01": ["cobalion"],
    "0639-01": ["terrakion"],
    "0640-01": ["virizion"],
    "0658-02": ["greninja"],
    "0894-01": ["regieleki"],
    "0895-01": ["regidrago"],
    "0945-01": ["grafaiai"],
    "0973-01": ["flamigo"],
    "0977-01": ["dondozo"],
    "0978-01": ["tatsugiri"],
    "0978-02": ["tatsugiri-mega"],
}

TYPE_SLUGS = {
    "normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison",
    "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark",
    "steel", "fairy",
}

LEARNER_RE = re.compile(r"pokedex-champions/([a-z0-9-]+)")
HEADING_RE = re.compile(r"Pok[ée]mon That Learn[^<]*")

slug_to_form = {}
for form_id, slugs in FORMS.items():
    for s in slugs:
        slug_to_form[s] = form_id


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8", "replace")


def learners(html):
    """ผู้เรียนในหัวข้อ Standard Moves (ตัด type link ออก)"""
    m = HEADING_RE.search(html)
    body = html[m.start():] if m else html
    found = set()
    for slug in LEARNER_RE.findall(body):
        if slug in TYPE_SLUGS:
            continue
        found.add(slug)
    return found


def main():
    rows = []
    failed = []
    missing_heading = []

    for i, (move_id, slug) in enumerate(sorted(MOVES.items()), 1):
        url = BASE.format(slug)
        try:
            html = fetch(url)
        except urllib.error.HTTPError as e:
            failed.append((move_id, slug, f"HTTP {e.code}"))
            time.sleep(0.3)
            continue
        except Exception as e:  # noqa: BLE001 - รายงานแล้วไปต่อ
            failed.append((move_id, slug, repr(e)))
            time.sleep(0.3)
            continue

        if not HEADING_RE.search(html):
            missing_heading.append((move_id, slug))

        slugs = learners(html)
        for s in slugs:
            form_id = slug_to_form.get(s)
            if form_id:
                rows.append((form_id, move_id))
        print(f"[{i:2d}/{len(MOVES)}] {move_id:<18} learners={len(slugs):3d} matched={sum(1 for s in slugs if s in slug_to_form)}",
              flush=True)
        time.sleep(0.4)

    rows = sorted(set(rows))
    print(f"\nmoves ok={len(MOVES) - len(failed)} failed={len(failed)}")
    for f in failed:
        print("  FAIL", *f)
    if missing_heading:
        print("  no-learners-heading:", ", ".join(m for m, _ in missing_heading))
    print(f"learnset rows={len(rows)}")

    out = [
        "-- Learnset จาก Serebii Attackdex Champions (invert: move -> ผู้เรียน)",
        "-- สร้างโดย scripts/fetch-learnsets.py — หน้า move แต่ละหน้าแสดงหัวข้อ",
        "-- 'Pokémon That Learn <Move> as standard in Pokémon Champions' ครบถ้วน",
        "-- เก็บเฉพาะ move ที่อยู่ในตาราง move ของโปรเจกต์ (62) และ form ของ roster (28)",
        "",
        "insert into source (id, name, url, license, priority, terms_ok, notes) values",
        "  ('serebii-attackdex-learners', 'Serebii Attackdex — learner lists',",
        "   'https://www.serebii.net/attackdex-champions/', null, 2, false,",
        "   'หัวข้อ Pokémon That Learn <Move> as standard in Pokémon Champions')",
        "on conflict (id) do nothing;",
        "",
        "insert into form_learnset (form_id, move_id, data_version, source_id, last_verified_at) values",
    ]
    values = [f"  ('{f}', '{m}', '1.3.0', 'serebii-attackdex-learners', '2026-12-04T00:00:00Z')"
              for f, m in rows]
    out.append(",\n".join(values) if values else "  -- (none)")
    out += [
        "on conflict (form_id, move_id, data_version) do update",
        "  set source_id = excluded.source_id,",
        "      last_verified_at = excluded.last_verified_at;",
        "",
        "insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)",
        "select 'form_learnset', l.form_id || '/' || l.move_id, 'move_id',",
        "       'serebii-attackdex-learners', 'VERIFIED',",
        "       'หัวข้อ Pokémon That Learn ' || m.name_en || ' (Attackdex Champions)',",
        "       '2026-12-04T00:00:00Z'",
        "from form_learnset l join move m on m.id = l.move_id",
        "where l.source_id = 'serebii-attackdex-learners'",
        "on conflict (entity_kind, entity_id, field) do update",
        "  set source_id = excluded.source_id,",
        "      status = excluded.status,",
        "      notes = excluded.notes,",
        "      retrieved_at = excluded.retrieved_at;",
        "",
    ]

    path = ROOT / "db" / "seeds" / "019_learnsets_serebii.sql"
    path.write_text("\n".join(out), encoding="utf-8")
    print("wrote", path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
