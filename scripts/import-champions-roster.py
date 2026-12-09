#!/usr/bin/env python3
"""นำเข้า roster / abilities / base stats / learnset ของ Pokémon Champions (M-D) จาก Serebii

ที่มา (server-rendered HTML, parse ด้วย regex):
  - roster:  https://www.serebii.net/pokemonchampions/pokemon.shtml
  - reg M-D: https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-d.shtml
  - reg M-C: https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-c.shtml
  - dex:     https://www.serebii.net/pokedex-champions/<slug>/

ผลลัพธ์: SQL seed ไฟล์เดียว (default db/seeds/026_champions_roster_m_d.sql)
  - pokemon_form / species / ability / move (เฉพาะที่ยังไม่มี)
  - form_ability / form_learnset
  - regulation_form (M-D) / regulation_item (M-D) / regulation_move (derive ใหม่)
  - field_provenance + sync_issue (สถานะ PROPOSED)
ไม่ทับค่าที่มีอยู่แล้ว: form ที่มีใน DB ถูกข้ามและรายงานเป็น diff

ใช้:
  python -u scripts/import-champions-roster.py --emit db/seeds/026_champions_roster_m_d.sql
  python -u scripts/import-champions-roster.py --emit /tmp/test.sql --limit 5   # ทดสอบเร็ว
"""

import argparse
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path(os.environ.get("CHAMP_CACHE", "/tmp/champ-cache"))
UA = "Mozilla/5.0 (compatible; champs-team-builder/0.1)"
VERSION = "1.3.0"
RETRIEVED = "2026-12-08T00:00:00Z"
TS = "'" + RETRIEVED + "'::timestamptz"   # literal สำหรับคอลัมน์ timestamptz

ROSTER_URL = "https://www.serebii.net/pokemonchampions/pokemon.shtml"
REG_MD_URL = "https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-d.shtml"
REG_MC_URL = "https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-c.shtml"
DEX_URL = "https://www.serebii.net/pokedex-champions/{}/"

CATEGORY = {"other": "STATUS", "physical": "PHYSICAL", "special": "SPECIAL"}

# sprite suffix → ชื่อฟอร์ม (Serebii ใช้ชื่อเดียวกับ base สำหรับ regional form)
SUFFIX_FORM = {"a": "Alola", "g": "Galar", "h": "Hisui", "p": "Paldea", "b": "Battle Bond"}

def log(*a):
    print(*a, flush=True)


# ------------------------------------------------------------------ fetch/cache

def fetch(url, name, refresh=False):
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / name
    if path.exists() and not refresh and path.stat().st_size > 2000:
        return path.read_text(encoding="cp1252", errors="replace")
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as res:
                raw = res.read()
            text = raw.decode("cp1252", errors="replace")
            if len(text) < 2000:
                raise ValueError(f"short response ({len(text)} bytes)")
            path.write_text(text, encoding="cp1252", errors="replace")
            return text
        except (urllib.error.URLError, ValueError, TimeoutError) as err:
            last = err
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"fetch failed: {url} ({last})")


# ------------------------------------------------------------------ psql helpers

def psql(sql):
    env = dict(os.environ)
    bin_ = env.get("PSQL_BIN") or os.path.expanduser("~/.champs-pg/pgsql/bin/psql")
    cmd = [bin_, "-h", env.get("PGHOST", "127.0.0.1"), "-p", env.get("PGPORT", "55432"),
           "-U", env.get("PGUSER", "champs"), "-d", env.get("PGDATABASE", "champs"), "-tA", "-c", sql]
    out = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8")
    if out.returncode != 0:
        raise RuntimeError(out.stderr.strip())
    return [line for line in out.stdout.splitlines() if line.strip()]


def db_state():
    forms = {}
    form_types = {}
    for line in psql("select id, species_dex_number, lower(name_en), coalesce(type1,''), coalesce(type2,'') from pokemon_form"):
        fid, dex, name, t1, t2 = line.split("|")
        forms[(int(dex), name)] = fid
        form_types[fid] = (t1, t2)
    move_types = {}
    for line in psql("select id, coalesce(type_id,'') from move"):
        mid, ty = line.split("|")
        move_types[mid] = ty
    moves = {line for line in psql("select id from move")}
    abilities = {line for line in psql("select id from ability")}
    types = {line for line in psql("select id from type")}
    items = {line.split("|")[0] for line in psql("select id, name_en from item")}
    return {"forms": forms, "form_types": form_types, "move_types": move_types,
            "moves": moves, "abilities": abilities, "types": types, "items": items}


# ------------------------------------------------------------------ parse roster

ROW_RE = re.compile(r"<tr>(.*?)</tr>", re.S)
DEX_RE = re.compile(r"#(\d{3,4})")
SPRITE_RE = re.compile(r"pokemon/small/([0-9]{3,4}(?:-[a-z0-9]+)?)\.png")
LINK_RE = re.compile(r'href="/pokedex-champions/([a-z0-9-]+)/">([^<]+)<br')
TYPE_RE = re.compile(r"pokedex-bw/type/([a-z]+)\.gif")


# แถวสลับสี: class="fooinfo" / class="fooben"
DATA_ROW_RE = re.compile(r'<td align="center" class="foo(?:info|ben)">\s*#(\d{3,4})\s*</td>')


def parse_roster(html):
    start = html.find("List of Available")
    if start < 0:
        raise RuntimeError("roster: 'List of Available' not found")
    html = html[start:]
    # แต่ละแถวมี <table> ซ้อนอยู่ข้างใน จึงตัดด้วยตำแหน่งของเลข No. แทนการจับ </tr>
    marks = [(m.start(), m.group(1)) for m in DATA_ROW_RE.finditer(html)]
    rows = []
    for idx, (pos, dex) in enumerate(marks):
        end = marks[idx + 1][0] if idx + 1 < len(marks) else min(len(html), pos + 3000)
        seg = html[pos:end]
        sprite_m = SPRITE_RE.search(seg)
        link_m = LINK_RE.search(seg)
        if not (sprite_m and link_m):
            continue
        types = TYPE_RE.findall(seg)
        sprite = sprite_m.group(1)                      # 003, 003-m, 026-a
        suffix = sprite.split("-", 1)[1] if "-" in sprite else ""
        name = re.sub(r"\s+", " ", link_m.group(2)).strip()
        rows.append({
            "dex": int(dex),
            "slug": link_m.group(1),
            "name": name,
            "sprite": sprite,
            "suffix": suffix,
            "is_mega": bool(re.match(r"^m[a-z]*$", suffix)) or name.lower().startswith("mega "),
            "type1": types[0] if types else None,
            "type2": types[1] if len(types) > 1 else None,
        })
    return rows


def parse_reg_items(html, header):
    i = html.find(header)
    if i < 0:
        return []
    seg = html[i:i + 80000]
    nxt = seg.find("<h2", 10)          # จบที่หัวข้อถัดไป
    if nxt > 0:
        seg = seg[:nxt]
    out = []
    for m in re.finditer(r'href="/itemdex/([a-z0-9-]+)\.shtml">([^<]+)</a>', seg):
        name = re.sub(r"\s+", " ", m.group(2)).strip()
        if name not in [n for _, n in out]:
            out.append((m.group(1), name))
    return out


# ------------------------------------------------------------------ parse dex page

MOVE_ROW_RE = re.compile(
    r'<td rowspan="2" class="fooinfo"><a href="/attackdex-champions/([a-z0-9-]+)\.shtml">([^<]+)</a></td>\s*'
    r'<td class="cen"><img src="/pokedex-bw/type/([a-z]+)\.gif"[^>]*>\s*</td>\s*'
    r'<td class="cen"><img src="/pokedex-bw/type/([a-z]+)\.png"',
    re.S,
)
STAT_RE = re.compile(r"<td[^>]*>\s*(\d{1,3})\s*</td>")


def slugify_move(name):
    s = name.lower().replace("\u2019", "").replace("'", "").replace(".", "")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s


def parse_dex(html):
    title = re.search(r"<title>(.*?)</title>", html, re.S)
    dex = None
    name = None
    if title:
        m = re.match(r"\s*(.*?)\s*-\s*#(\d{1,4})", title.group(1))
        if m:
            name, dex = m.group(1), int(m.group(2))
    name = name.replace("Pok&eacute;mon", "Pokemon") if name else name

    abilities = []
    i = html.find("<b>Abilities</b>")
    if i >= 0:
        seg = html[i:html.find("</td>", i)]
        names = [re.sub(r"\s+", " ", n).strip()
                 for n in re.findall(r"<b>([^<]+)</b>", seg)]
        abilities = [n for n in names[1:] if n]   # ชื่อแรกคือหัวข้อ "Abilities"

    stats = None
    i = html.find("Base Stats - Total")
    if i >= 0:
        seg = html[i:i + 3000]
        j = seg.find("Max Stats")
        if j > 0:
            seg = seg[:j]
        nums = [int(n) for n in STAT_RE.findall(seg)]
        if len(nums) >= 6:
            stats = nums[:6]

    moves = []
    i = html.find("Standard Moves")
    if i >= 0:
        for slug, mname, mtype, cat in MOVE_ROW_RE.findall(html[i:]):
            moves.append({
                "slug": slug,
                "name": re.sub(r"\s+", " ", mname).strip(),
                "type": mtype,
                "category": CATEGORY.get(cat, "STATUS"),
            })

    return {"dex": dex, "name": name, "abilities": abilities, "stats": stats, "moves": moves}


# ------------------------------------------------------------------ sql helpers

def q(value):
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, int):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def batches(rows, size=500):
    for i in range(0, len(rows), size):
        yield rows[i:i + size]


# ------------------------------------------------------------------ main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--emit", required=True)
    ap.add_argument("--limit", type=int, default=0, help="จำกัดจำนวน slug (สำหรับทดสอบ)")
    ap.add_argument("--full", action="store_true",
                    help="emit ทุก form ใน roster (insert ... on conflict do nothing) เพื่อให้ seed reproduce ได้")
    ap.add_argument("--refresh", action="store_true")
    ap.add_argument("--delay", type=float, default=0.7)
    args = ap.parse_args()

    log("S1 fetch roster + regulation pages")
    roster = parse_roster(fetch(ROSTER_URL, "roster.html", args.refresh))
    reg_md = fetch(REG_MD_URL, "regmd.html", args.refresh)
    reg_mc = fetch(REG_MC_URL, "regmc.html", args.refresh)
    items_md = parse_reg_items(reg_md, "Newly Added Items")
    items_mc = parse_reg_items(reg_mc, "Newly Added Items")
    log(f"   roster rows={len(roster)}  new items M-D={len(items_md)}  M-C={len(items_mc)}")

    state = db_state()
    log(f"   DB: forms={len(state['forms'])} moves={len(state['moves'])} "
        f"abilities={len(state['abilities'])} items={len(state['items'])}")
    # เก็บค่าที่มีอยู่ก่อน เพื่อตรวจ conflict ได้แม้โหมด --full จะล้าง state
    orig_form_types = dict(state["form_types"])
    orig_move_types = dict(state["move_types"])
    if args.full:
        # ให้ผลลัพธ์ไม่ขึ้นกับว่า DB มีอะไรอยู่แล้ว: ทุกแถวถูก emit แต่ on conflict do nothing
        state["forms"] = {}
        state["abilities"] = set()
        state["moves"] = set()
        log("   --full: emit ทุก form/move/ability ใน roster")

    # ---------- S2: กำหนด form id ให้ทุกแถวของ roster
    by_dex = {}
    for row in roster:
        by_dex.setdefault(row["dex"], []).append(row)

    diff = []
    conflicts = []         # ค่าที่แหล่งใหม่ขัดกับค่าที่มีอยู่ (ไม่ทับ — รายงานเป็น sync_issue)
    species_names = {}
    for dex, rows in sorted(by_dex.items()):
        base = next((r for r in rows if not r["suffix"]), rows[0])
        species_names[dex] = re.sub(r"^Mega\s+", "", base["name"])
        used = set()
        for row in rows:
            existing = state["forms"].get((dex, row["name"].lower()))
            row["existing_id"] = existing
            if existing:
                used.add(int(existing.split("-")[1]))

        n = 1
        for row in rows:
            if row["existing_id"]:
                continue
            while n in used:
                n += 1
            row["new_id"] = f"{dex:04d}-{n:02d}"
            used.add(n)

    new_forms = []
    mega_allowed = {}          # dex -> bool (base form มี mega ใน roster)
    base_ids = {}
    for dex, rows in sorted(by_dex.items()):
        base_name = species_names[dex]
        base_row = next((r for r in rows if not r["suffix"]), rows[0])
        base_id = base_row["existing_id"] or base_row.get("new_id")
        base_ids[dex] = base_id
        if any(r["is_mega"] for r in rows):
            mega_allowed[dex] = True
        for row in rows:
            fid = row["existing_id"] or row.get("new_id")
            if not fid:
                continue
            old_types = orig_form_types.get(fid)
            if old_types and row["type1"] and old_types[0] and row["type1"] != old_types[0]:
                conflicts.append(("pokemon_form", fid, "type1",
                                 f"db={old_types[0]} serebii={row['type1']}"))
            if old_types and row["type2"] and old_types[1] and row["type2"] != old_types[1]:
                conflicts.append(("pokemon_form", fid, "type2",
                                  f"db={old_types[1]} serebii={row['type2']}"))
            if row["existing_id"]:
                if (row["type1"], row["type2"]) != (None, None):
                    diff.append({"kind": "form-exists", "id": fid, "slug": row["slug"],
                                 "name": row["name"]})
                continue
            if row["is_mega"]:
                fname = "Mega" if row["name"].lower() == f"mega {base_name.lower()}" else row["name"]
            elif row["name"].lower() == base_name.lower():
                # ฟอร์มภูมิภาคใช้ชื่อเดียวกับ base → แยกด้วย sprite suffix
                fname = SUFFIX_FORM.get(row["suffix"],
                                        row["suffix"].upper() if row["suffix"] else "Default")
            else:
                fname = row["name"]
            new_forms.append({
                "id": fid, "dex": dex, "name": row["name"], "form_name": fname,
                "is_mega": row["is_mega"], "mega_of": base_id if row["is_mega"] else None,
                "type1": row["type1"], "type2": row["type2"],
                "slug": row["slug"], "suffix": row["suffix"],
            })
    log(f"   new forms={len(new_forms)}  existing matched="
        f"{len(roster) - len(new_forms)}")

    # ---------- S3: ดึงหน้า dex ต่อ slug
    slugs = sorted({f["slug"] for f in new_forms} | {r["slug"] for r in roster})
    if args.limit:
        slugs = slugs[:args.limit]
    log(f"   fetching {len(slugs)} dex pages (~{len(slugs) * args.delay:.0f}s)")
    dex_cache = {}
    failures = []
    for idx, slug in enumerate(slugs, 1):
        try:
            html = fetch(DEX_URL.format(slug), f"dex-{slug}.html", args.refresh)
            parsed = parse_dex(html)
            if not parsed["stats"] or not parsed["moves"]:
                failures.append((slug, "missing stats/moves"))
            dex_cache[slug] = parsed
        except Exception as err:  # noqa: BLE001 - รายงานแล้วไปต่อ
            failures.append((slug, str(err)))
        if idx % 25 == 0:
            log(f"     {idx}/{len(slugs)} (fail={len(failures)})")
        time.sleep(args.delay)
    if failures:
        log(f"   WARN dex pages failed/incomplete={len(failures)}: {failures[:5]}")

    # ---------- S4: เคลียร์ entity ใหม่
    new_moves = {}           # id -> {name, type, category}
    new_abilities = {}       # id -> name
    new_form_ability = []    # (form_id, ability_id, slot)
    new_learnset = []        # (form_id, move_id)
    form_stats = []          # (form_id, stats)
    for f in new_forms:
        page = dex_cache.get(f["slug"])
        if not page:
            continue
        # หน้า dex ของ Mega ใช้ slug เดียวกับร่างปกติ → stats/abilities ของ Mega ไม่ได้อยู่หน้านั้น
        if f["is_mega"]:
            for mv in page.get("moves") or []:
                mid = slugify_move(mv["name"])
                if mv["type"] not in state["types"]:
                    continue
                if mid not in state["moves"]:
                    new_moves[mid] = {"name": mv["name"], "type": mv["type"],
                                      "category": mv["category"]}
                new_learnset.append((f["id"], mid))
            continue
        if page.get("stats"):
            form_stats.append((f["id"], page["stats"]))
        for slot, ab_name in enumerate(page.get("abilities") or [], 1):
            ab_id = re.sub(r"[^a-z0-9]+", "-", ab_name.lower().replace("'", "")).strip("-")
            if not ab_id:
                continue
            if ab_id not in state["abilities"]:
                new_abilities[ab_id] = ab_name
            new_form_ability.append((f["id"], ab_id, min(slot, 3)))
        for mv in page.get("moves") or []:
            mid = slugify_move(mv["name"])
            if mv["type"] not in state["types"]:
                continue
            old_ty = orig_move_types.get(mid)
            if old_ty and old_ty != mv["type"]:
                conflicts.append(("move", mid, "type_id",
                                  f"db={old_ty} serebii={mv['type']}"))
            if mid not in state["moves"]:
                new_moves[mid] = {"name": mv["name"], "type": mv["type"],
                                  "category": mv["category"]}
            new_learnset.append((f["id"], mid))

    log(f"   new moves={len(new_moves)}  new abilities={len(new_abilities)}  "
        f"form_ability={len(new_form_ability)}  learnset={len(new_learnset)}")

    # ---------- S5: item ใหม่ของ M-D
    all_items_md = []
    seen_item = set()
    for _slug, name in items_mc + items_md:
        iid = slugify_move(name)          # ใช้ id แบบ kebab ให้ตรงกับ item เดิม
        if iid in seen_item:
            continue
        seen_item.add(iid)
        all_items_md.append((iid, name))
    new_items = [(s, n) for s, n in all_items_md if s not in state["items"]]
    log(f"   items M-D total={len(all_items_md)}  new item rows={len(new_items)}")

    # ---------- S6: emit SQL
    out = []
    w = out.append
    w("-- Pokémon Champions roster/learnset import (Serebii) — GENERATED by scripts/import-champions-roster.py")
    w(f"-- generated: {time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}  version {VERSION}")
    w("-- ค่าใหม่ทั้งหมดเป็น PROPOSED; form/entity ที่มีอยู่แล้วไม่ถูกแก้")
    w("")

    w("insert into source (id, name, url, license, priority, terms_ok, notes) values")
    w(f"  ('serebii-roster-champions', 'Serebii — Champions Available Pokémon', {q(ROSTER_URL)}, null, 2, false,")
    w(f"   'roster ต่อ form + delta item ต่อ regulation; ต้องขออนุญาตก่อนใช้เชิงพาณิชย์'),")
    w(f"  ('serebii-pokedex-champions', 'Serebii — Champions Pokédex pages', {q('https://www.serebii.net/pokedex-champions/')}, null, 2, false,")
    w("   'abilities/base stats/standard moves ต่อ form')")
    w("on conflict (id) do nothing;")
    w("")

    # species
    existing_dex = (set() if args.full
                    else {int(x) for x in psql("select dex_number from species")})
    species_rows = []
    for dex, name in sorted(species_names.items()):
        if dex in existing_dex:
            continue
        species_rows.append((dex, name))
    if species_rows:
        w("-- species ที่ยังไม่มีใน DB")
        w("insert into species (dex_number, name_en) values")
        w(",\n".join(f"  ({d}, {q(n)})" for d, n in species_rows))
        w("on conflict (dex_number) do nothing;")
        w("")

    # forms — แยกร่างปกติกับ Mega เพื่อให้ FK mega_of_form_id เห็น base row ก่อน
    def emit_forms(rows, title):
        if not rows:
            return
        w(f"-- {title} ({len(rows)})")
        w("insert into pokemon_form (id, species_dex_number, name_en, form_name, is_mega, mega_of_form_id,")
        w("                          type1, type2, data_version, source_id, last_verified_at) values")
        w(",\n".join(
            f"  ({q(f['id'])}, {f['dex']}, {q(f['name'])}, {q(f['form_name'])}, "
            f"{q(f['is_mega'])}, {q(f['mega_of'])}, {q(f['type1'])}, {q(f['type2'])}, "
            f"{q(VERSION)}, 'serebii-roster-champions', {TS})"
            for f in rows
        ))
        w("on conflict (id) do nothing;")
        w("")

    emit_forms([f for f in new_forms if not f["is_mega"]], "form ใหม่")
    emit_forms([f for f in new_forms if f["is_mega"]], "mega form ใหม่")

    # base stats
    if form_stats:
        w("-- base stats จากหน้า Pokédex Champions")
        w("with s(form_id, hp, atk, def, spa, spd, spe) as (values")
        w(",\n".join(f"  ({q(fid)}, {st[0]}, {st[1]}, {st[2]}, {st[3]}, {st[4]}, {st[5]})"
                    for fid, st in form_stats))
        w(")")
        w("update pokemon_form f set base_hp=s.hp, base_atk=s.atk, base_def=s.def,")
        w("       base_spa=s.spa, base_spd=s.spd, base_spe=s.spe")
        w("  from s where f.id = s.form_id and f.base_hp is null;")
        w("")

    # abilities
    if new_abilities:
        w("-- ability ใหม่")
        w("insert into ability (id, name_en, source_id, last_verified_at) values")
        w(",\n".join(f"  ({q(aid)}, {q(nm)}, 'serebii-pokedex-champions', {TS})"
                    for aid, nm in sorted(new_abilities.items())))
        w("on conflict (id) do nothing;")
        w("")

    if new_form_ability:
        w("-- ability ต่อ form (slot ตามลำดับบนหน้า; hidden ยังไม่ยืนยัน)")
        for chunk in batches(new_form_ability):
            w("insert into form_ability (form_id, ability_id, slot, is_hidden) values")
            w(",\n".join(f"  ({q(fid)}, {q(aid)}, {slot}, false)" for fid, aid, slot in chunk))
            w("on conflict (form_id, ability_id) do nothing;")
        w("")

    # moves
    if new_moves:
        w("-- move ใหม่ (type/category จากหน้า dex; ไม่มี power/accuracy เพราะไม่ได้ดึง)")
        w("insert into move (id, name_en, type_id, category) values")
        w(",\n".join(f"  ({q(mid)}, {q(m['name'])}, {q(m['type'])}, {q(m['category'])})"
                    for mid, m in sorted(new_moves.items())))
        w("on conflict (id) do nothing;")
        w("")

    if new_learnset:
        w("-- learnset (Standard Moves) ต่อ form")
        for chunk in batches(new_learnset):
            w("insert into form_learnset (form_id, move_id, data_version, source_id, last_verified_at) values")
            w(",\n".join(f"  ({q(fid)}, {q(mid)}, {q(VERSION)}, 'serebii-pokedex-champions', {TS})"
                        for fid, mid in chunk))
            w("on conflict (form_id, move_id, data_version) do nothing;")
        w("")

    # items
    if new_items:
        w("-- item ใหม่จากหน้า regulation M-D (ราคา/acquisition ยังไม่ยืนยัน)")
        w("insert into item (id, name_en, source_id, last_verified_at) values")
        w(",\n".join(f"  ({q(s)}, {q(n)}, 'serebii-roster-champions', {TS})"
                    for s, n in new_items))
        w("on conflict (id) do nothing;")
        w("")

    # regulation_form M-D = roster
    reg_forms = []
    for dex, rows in sorted(by_dex.items()):
        for row in rows:
            fid = row["existing_id"] or row.get("new_id")
            if not fid:
                continue
            is_base = not row["suffix"]
            reg_forms.append((fid, bool(is_base and mega_allowed.get(dex))))
    w(f"-- regulation_form M-D: {len(reg_forms)} form (mega_allowed อยู่ที่ base form)")
    for chunk in batches(reg_forms):
        w("insert into regulation_form (regulation_id, form_id, is_eligible, mega_allowed, source_id, last_verified_at) values")
        w(",\n".join(f"  ('M-D', {q(fid)}, true, {q(ma)}, 'serebii-roster-champions', {TS})"
                    for fid, ma in chunk))
        w("on conflict (regulation_id, form_id) do nothing;")
    w("")

    # regulation_item M-D = union item M-C + ใหม่
    w("-- regulation_item M-D = item ที่มีใน listing M-C + ที่ M-D ประกาศเพิ่ม")
    w("insert into regulation_item (regulation_id, item_id, is_legal, source_id, last_verified_at)")
    w("select 'M-D', i.item_id, true, 'serebii-roster-champions', " + TS)
    w("  from regulation_item i")
    w(" where i.regulation_id = 'M-C'")
    w("on conflict (regulation_id, item_id) do nothing;")
    if new_items:
        w("insert into regulation_item (regulation_id, item_id, is_legal, source_id, last_verified_at) values")
        w(",\n".join(f"  ('M-D', {q(s)}, true, 'serebii-roster-champions', {TS})"
                    for s, _ in new_items))
        w("on conflict (regulation_id, item_id) do nothing;")
    w("")

    # regulation_move M-D = union ของ learnset/regulation_form
    w("-- regulation_move M-D derive ใหม่: union ของ form_learnset ของ form ที่ eligible")
    w("insert into regulation_move (regulation_id, move_id, is_legal)")
    w("select distinct 'M-D', l.move_id, true")
    w("  from regulation_form rf")
    w("  join form_learnset l on l.form_id = rf.form_id")
    w(" where rf.regulation_id = 'M-D' and rf.is_eligible")
    w("on conflict (regulation_id, move_id) do nothing;")
    w("")

    # regulation_ability M-D = union form_ability
    w("insert into regulation_ability (regulation_id, ability_id, is_legal)")
    w("select distinct 'M-D', fa.ability_id, true")
    w("  from regulation_form rf")
    w("  join form_ability fa on fa.form_id = rf.form_id")
    w(" where rf.regulation_id = 'M-D' and rf.is_eligible")
    w("on conflict (regulation_id, ability_id) do nothing;")
    w("")

    # provenance
    w("-- provenance: ค่าใหม่ทั้งหมด PROPOSED")
    w("insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)")
    if new_forms:
        w("select 'pokemon_form', id, 'roster', 'serebii-roster-champions', 'PROPOSED'::verification_status,")
        w("       'roster row จากหน้า Available Pokémon (M-D)', " + TS)
        w(f"  from pokemon_form where id in ({', '.join(q(f['id']) for f in new_forms)})")
        w("on conflict (entity_kind, entity_id, field) do nothing;")
        w("insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)")
        w("select 'pokemon_form', id, 'base_stats', 'serebii-pokedex-champions', 'PROPOSED'::verification_status,")
        w("       'Base Stats row (หน้า Pokédex Champions)', " + TS)
        w(f"  from pokemon_form where id in ({', '.join(q(f['id']) for f in new_forms)}) and base_hp is not null")
        w("on conflict (entity_kind, entity_id, field) do nothing;")
        w("insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)")
        w("select 'pokemon_form', id, 'type', 'serebii-roster-champions', 'PROPOSED'::verification_status,")
        w("       'type จากหน้า Available Pokémon', " + TS)
        w(f"  from pokemon_form where id in ({', '.join(q(f['id']) for f in new_forms)})")
        w("on conflict (entity_kind, entity_id, field) do nothing;")
    if new_form_ability:
        w("insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)")
        w("select distinct 'form_ability', form_id, 'ability_id', 'serebii-pokedex-champions', 'PROPOSED'::verification_status,")
        w("       'Abilities line (ลำดับ slot ตามหน้า; hidden ไม่ระบุ)', " + TS)
        w(f"  from form_ability where form_id in ({', '.join(q(f['id']) for f in new_forms)})")
        w("on conflict (entity_kind, entity_id, field) do nothing;")
    if new_learnset:
        w("insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)")
        w("select distinct 'form_learnset', form_id, 'move_id', 'serebii-pokedex-champions', 'PROPOSED'::verification_status,")
        w("       'Standard Moves table', " + TS)
        w(f"  from form_learnset where form_id in ({', '.join(q(f['id']) for f in new_forms)})")
        w("on conflict (entity_kind, entity_id, field) do nothing;")
    w("insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)")
    w("select 'regulation_form', 'M-D/' || form_id, 'is_eligible', 'serebii-roster-champions', 'PROPOSED'::verification_status,")
    w("       'roster M-D (Available Pokémon + Newly Useable)', " + TS)
    w("  from regulation_form where regulation_id = 'M-D'")
    w("on conflict (entity_kind, entity_id, field) do nothing;")
    w("insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)")
    w("select 'regulation_ability', 'M-D/' || ability_id, 'is_legal', 'serebii-roster-champions', 'PROPOSED'::verification_status,")
    w("       'derive จาก regulation_form × form_ability (M-D)', " + TS)
    w("  from regulation_ability where regulation_id = 'M-D'")
    w("on conflict (entity_kind, entity_id, field) do nothing;")
    w("insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)")
    w("select 'regulation_item', 'M-D/' || item_id, 'is_legal', 'serebii-roster-champions', 'PROPOSED'::verification_status,")
    w("       'item listing M-C + Newly Added Items ของ M-D', " + TS)
    w("  from regulation_item where regulation_id = 'M-D'")
    w("on conflict (entity_kind, entity_id, field) do nothing;")
    w("")

    # conflicts: ไม่ทับค่าเดิม แต่เปิด issue ไว้ตรวจ
    uniq_conflicts = sorted(set(conflicts))
    if uniq_conflicts:
        w(f"-- ค่าที่แหล่งใหม่ขัดกับข้อมูลเดิม {len(uniq_conflicts)} รายการ (ไม่ทับค่าเดิม)")
        for kind, eid, field, detail in uniq_conflicts:
            w("insert into sync_issue (entity_kind, entity_id, field, detail, status)")
            w(f"select {q(kind)}, {q(eid)}, {q(field)}, {q('แหล่งใหม่ขัดกับค่าเดิม: ' + detail)}, 'NEEDS_VERIFICATION'::verification_status")
            w(f" where not exists (select 1 from sync_issue where entity_kind = {q(kind)} and entity_id = {q(eid)} and field = {q(field)});")
        w("")

    # sync_issue: เติมจาก provenance ที่ยังไม่ VERIFIED (รันซ้ำได้)
    w("-- sync_issue: เปิดป้ายให้ field ที่ยังไม่ VERIFIED (idempotent)")
    w("insert into sync_issue (entity_kind, entity_id, field, detail, status)")
    w("select p.entity_kind, p.entity_id, p.field,")
    w("       'ค่าที่ไม่ได้ยืนยันจากแหล่ง: source=' || p.source_id || coalesce(' — ' || p.notes, ''),")
    w("       p.status")
    w("  from field_provenance p")
    w(" where p.status <> 'VERIFIED'")
    w("   and not exists (")
    w("     select 1 from sync_issue s")
    w("      where s.entity_kind = p.entity_kind")
    w("        and s.entity_id is not distinct from p.entity_id")
    w("        and s.field     is not distinct from p.field")
    w("   );")
    w("")

    Path(args.emit).write_text("\n".join(out) + "\n", encoding="utf-8")
    log(f"S7 wrote {args.emit} ({len(out)} lines)")

    report = {
        "roster_rows": len(roster),
        "new_forms": len(new_forms),
        "existing_forms_matched": len(roster) - len(new_forms),
        "dex_pages": len(dex_cache),
        "dex_failures": failures,
        "new_moves": len(new_moves),
        "new_abilities": len(new_abilities),
        "form_ability_rows": len(new_form_ability),
        "learnset_rows": len(new_learnset),
        "items_md": len(all_items_md),
        "new_items": [s for s, _ in new_items],
        "diff_count": len(diff),
        "conflicts": len(uniq_conflicts),
    }
    Path("/tmp/champ-import-report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    log("report:", json.dumps(report, ensure_ascii=False)[:600])
    if failures:
        log("WARN: มีหน้า dex ที่ fail/incomplete — ตรวจก่อน apply")
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
