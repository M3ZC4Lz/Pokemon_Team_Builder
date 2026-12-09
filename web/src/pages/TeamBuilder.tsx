import { useEffect, useState } from 'react';
import { Teams, Data, Advisors } from '../lib/api';
import { pokemonImageUrl, FALLBACK_IMAGE, itemImageUrl, ITEM_FALLBACK_IMAGE } from '../lib/sprites';
import type { TeamRecord, PokemonForm, ItemRecord, MoveRecord, ValidationFinding, AdvisorPokemonRec, AdvisorItemRec, AdvisorMovesetRec, AdvisorArchitectResult, AdvisorArchitectSlot, SlotInput } from "../lib/types";

type Slot = { formId: string; name: string; dex: number | null; abilityId: string | null; itemId: string | null; moves: string[]; sp: { hp:number;atk:number;def:number;spa:number;spd:number;spe:number }; iv: { hp:number;atk:number;def:number;spa:number;spd:number;spe:number }; nature: string };

const emptySlot = (): Slot => ({ formId: '', name: '', dex: null, abilityId: null, itemId: null, moves: ['', '', '', ''], sp: {hp:0,atk:0,def:0,spa:0,spd:0,spe:0}, iv: {hp:31,atk:31,def:31,spa:31,spd:31,spe:31}, nature: 'Hardy' });

const NATURES = ['Hardy','Lonely','Brave','Adamant','Naughty','Bold','Docile','Relaxed','Impish','Lax','Timid','Hasty','Serious','Jolly','Naive','Modest','Mild','Quiet','Bashful','Rash','Calm','Gentle','Sassy','Careful','Quirky'];
const NATURE_MOD = {
  Lonely:{up:'atk',down:'def'}, Brave:{up:'atk',down:'spe'}, Adamant:{up:'atk',down:'spa'}, Naughty:{up:'atk',down:'spd'},
  Bold:{up:'def',down:'atk'}, Relaxed:{up:'def',down:'spe'}, Impish:{up:'def',down:'spa'}, Lax:{up:'def',down:'spd'},
  Timid:{up:'spe',down:'atk'}, Hasty:{up:'spe',down:'def'}, Jolly:{up:'spe',down:'spa'}, Naive:{up:'spe',down:'spd'},
  Modest:{up:'spa',down:'atk'}, Mild:{up:'spa',down:'def'}, Quiet:{up:'spa',down:'spe'}, Rash:{up:'spa',down:'spd'},
  Calm:{up:'spd',down:'atk'}, Gentle:{up:'spd',down:'def'}, Sassy:{up:'spd',down:'spe'}, Careful:{up:'spd',down:'spa'},
};


export default function TeamBuilder() {
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [selected, setSelected] = useState<TeamRecord | null>(null);
  const [name, setName] = useState('My Team');
  const [format, setFormat] = useState('SINGLE');
  const [reg, setReg] = useState('M-D');
  const [slots, setSlots] = useState<Slot[]>(Array.from({ length: 6 }, emptySlot));
  const [items, setItems] = useState<ItemRecord[]>([]);
  const [abilitiesMap, setAbilitiesMap] = useState<Record<string, string[]>>({});
  const [movesMap, setMovesMap] = useState<Record<string, MoveRecord[]>>({});
  const [searchQ, setSearchQ] = useState<Record<number, string>>({});
  const [searchRes, setSearchRes] = useState<Record<number, PokemonForm[]>>({});
  const [result, setResult] = useState<any>(null);
  const [advisorRes, setAdvisorRes] = useState<{ pokemon?: AdvisorPokemonRec[]; items?: AdvisorItemRec[]; moveset?: AdvisorMovesetRec | null; architect?: AdvisorArchitectResult } | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<{kind:"move"|"ability"|"item"; id:string} | null>(null);
  const [detailData, setDetailData] = useState<any>(null);
  const [baseStatsMap, setBaseStatsMap] = useState<Record<number, {hp:number;atk:number;def:number;spa:number;spd:number;spe:number} | null>>({});

  async function refresh() {
    setTeams(await Teams.list());
  }
  useEffect(() => { refresh(); Data.items(reg).then(setItems).catch(() => setItems([])); }, [reg]);
  useEffect(() => {
    fetch('/base_stats.json').then((r) => r.json()).then((j) => setBaseStatsMap(j)).catch(() => setBaseStatsMap({}));
  }, []);

  async function loadTeam(t: TeamRecord) {
    setSelected(t);
    setName(t.name);
    setFormat(t.formatId || 'SINGLE');
    setReg(t.regulationId || 'M-D');
    const rec = await Teams.get(t.id);
    const newSlots = Array.from({ length: 6 }, emptySlot);
    for (const s of rec.slots || []) {
      const idx = s.slot - 1;
      if (idx < 0 || idx > 5) continue;
      newSlots[idx] = {
        formId: s.formId,
        name: s.formId,
        dex: null,
        abilityId: s.abilityId ?? null,
        itemId: s.itemId ?? null,
        moves: [...(s.moves || []), '', '', '', ''].slice(0, 4),
        sp: s.sp ? {hp:s.sp.hp??0,atk:s.sp.atk??0,def:s.sp.def??0,spa:s.sp.spa??0,spd:s.sp.spd??0,spe:s.sp.spe??0} : {hp:0,atk:0,def:0,spa:0,spd:0,spe:0},
        iv: {hp:31,atk:31,def:31,spa:31,spd:31,spe:31},
        nature: "Hardy",
      };
      try {
        const found = await Data.form(s.formId);
        if (found) { newSlots[idx].name = found.name_en; newSlots[idx].dex = found.species_dex_number; }
      } catch {}
      loadFormMeta(s.formId);
    }
    setSlots(newSlots);
  }

  async function loadFormMeta(formId: string) {
    if (!formId || abilitiesMap[formId]) return;
    try {
      const abs = await Data.abilities(formId);
      setAbilitiesMap((m) => ({ ...m, [formId]: abs }));
    } catch {}
    try {
      const mvs = await Data.moves(formId);
      setMovesMap((m) => ({ ...m, [formId]: mvs }));
    } catch {}
  }

  async function searchPokemon(slotIdx: number, q: string) {
    setSearchQ((s) => ({ ...s, [slotIdx]: q }));
    if (q.length < 2) { setSearchRes((s) => ({ ...s, [slotIdx]: [] })); return; }
    try {
      const rows = await Data.pokemon(reg, q);
      setSearchRes((s) => ({ ...s, [slotIdx]: rows }));
    } catch { setSearchRes((s) => ({ ...s, [slotIdx]: [] })); }
  }

  function pickPokemon(slotIdx: number, p: PokemonForm) {
    setSlots((prev) => {
      const copy = [...prev];
      copy[slotIdx] = { ...copy[slotIdx], formId: p.id, name: p.name_en, dex: p.species_dex_number, abilityId: null, itemId: copy[slotIdx].itemId, moves: ['', '', '', ''] };
      return copy;
    });
    setSearchRes((s) => ({ ...s, [slotIdx]: [] }));
    setSearchQ((s) => ({ ...s, [slotIdx]: p.name_en }));
    loadFormMeta(p.id);
  }

  function updateSlot(slotIdx: number, patch: Partial<Slot>) {
    setSlots((prev) => {
      const copy = [...prev];
      copy[slotIdx] = { ...copy[slotIdx], ...patch };
      return copy;
    });
  }

  async function openDetail(kind: "move"|"ability"|"item", id: string) {
    if (!id) return;
    setDetail({ kind, id });
    setDetailData(null);
    try {
      let base: any = null;
      if (kind === "move") base = await Data.moveDetail(id);
      else if (kind === "ability") base = await Data.abilityDetail(id);
      else {
        base = items.find((it) => it.id === id) ?? null;
      }
      // Attach competitive note from bundled knowledge (if any).
      try {
        const { competitiveNote } = await import('../lib/knowledge');
        const note = await competitiveNote(kind, id);
        if (note && base) base = { ...base, competitive_note: note };
      } catch {}
      setDetailData(base);
    } catch (e) { setDetailData({ error: String(e) }); }
  }


  async function create() {
    const t = await Teams.create({ name, formatId: format, regulationId: reg, slots: [] });
    await refresh();
    await loadTeam(t);
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    setBusy(true);
    setError(null);
    try {
      const slotInputs = slots
        .map((s, i) => s.formId ? { slot: i + 1, formId: s.formId, abilityId: s.abilityId, itemId: s.itemId, moves: s.moves.filter(Boolean), sp: s.sp } : null)
        .filter(Boolean);
      const t = await Teams.save(selected.id, { name, formatId: format, regulationId: reg, slots: slotInputs as SlotInput[] });
      setSelected(t);
      await refresh();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
      setResult({ error: msg });
    } finally {
      setSaving(false);
      setBusy(false);
    }
  }

  async function validate() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await Teams.validate(selected.id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  async function analyze() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await Teams.analysis(selected.id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function runPokemonAdvisor() {
    setBusy(true);
    setError(null);
    try {
      setAdvisorRes({ pokemon: await Advisors.pokemon({ teamTypes: [], regulationId: reg, format: format === 'DOUBLE' ? 'double' : 'single', limit: 6 }) });
    } catch (e: unknown) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }
  async function runItemAdvisor(_slotIdx: number) {
    setBusy(true);
    setError(null);
    try {
      const recs = await Advisors.items({ regulationId: reg, format: format === 'DOUBLE' ? 'double' : 'single', limit: 6 });
      setAdvisorRes({ items: recs });
    } catch (e: unknown) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }
  async function runMovesetAdvisor(slotIdx: number) {
    const s = slots[slotIdx];
    if (!s.name) return;
    setBusy(true);
    setError(null);
    try {
      const rec = await Advisors.moveset({ pokemonName: s.name, format: format === 'DOUBLE' ? 'double' : 'single', regulationId: reg });
      setAdvisorRes({ moveset: rec });
    } catch (e: unknown) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }
  async function runArchitect() {
    setBusy(true);
    setError(null);
    try {
    const res = await Advisors.architect({ mustHave: [], style: 'balance', format: format === 'DOUBLE' ? 'double' : 'single', regulationId: reg });
    setAdvisorRes({ architect: res });
    const newSlots = Array.from({ length: 6 }, emptySlot);
    for (const t of res.team || []) {
      const idx = t.slot - 1;
      if (idx < 0 || idx > 5) continue;
      try {
        const rows = await Data.pokemon(reg, t.name);
        const found = rows.find((r: PokemonForm) => r.name_en === t.name);
        if (found) {
          newSlots[idx] = { formId: found.id, name: found.name_en, dex: found.species_dex_number, abilityId: null, itemId: null, moves: [...t.moves, '', '', '', ''].slice(0, 4), sp: {hp:0,atk:0,def:0,spa:0,spd:0,spe:0}, iv: {hp:31,atk:31,def:31,spa:31,spd:31,spe:31}, nature: 'Hardy' };
          loadFormMeta(found.id);
          const abs = await Data.abilities(found.id);
          if (abs && abs.length) newSlots[idx].abilityId = abs[0];
        }
      } catch {}
    }
    setSlots(newSlots);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  return (
    <>
    <div className="space-y-6">
      <div className="pixel-panel">
        <h2 className="pixel-heading mb-4">Create Team</h2>
        <div className="flex flex-wrap gap-3">
          <input value={name} onChange={(e) => setName(e.target.value)} className="pixel-input flex-1 min-w-[160px]" />
          <select value={format} onChange={(e) => setFormat(e.target.value)} className="pixel-input">
            <option value="SINGLE">Single</option>
            <option value="DOUBLE">Double</option>
          </select>
          <select value={reg} onChange={(e) => setReg(e.target.value)} className="pixel-input">
            <option value="M-D">M-D</option>
            <option value="M-C">M-C</option>
          </select>
          <button onClick={create} className="pixel-btn pixel-btn-danger font-medium">Create</button>
          <button onClick={runArchitect} className="bg-[#FFCB05] text-[#202B3C] px-4 py-2  font-medium">AI Architect</button>
        </div>
      </div>

      {busy && <div className="text-sm text-[#2D75BB] font-medium">Working...</div>}
      {error && <div className="bg-red-50 border border-red-300 text-red-700 text-sm  p-3">{error}</div>}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="pixel-panel">
          <h3 className="pixel-heading mb-3">Saved Teams</h3>
          <ul className="space-y-2">
            {teams.map((t: TeamRecord) => (
              <li key={t.id}>
                <button onClick={() => loadTeam(t)} className={`w-full text-left px-3 py-2  border ${selected?.id === t.id ? 'border-[#2D75BB] bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                  {t.name} <span className="text-xs text-gray-500">({t.formatId})</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2 pixel-panel">
          <div className="flex items-center justify-between mb-4">
            <h3 className="pixel-heading">Slots</h3>
            <div className="flex gap-2">
              <button onClick={save} disabled={saving || !selected} className="bg-[#2D75BB] text-white px-3 py-1.5  text-sm disabled:opacity-50">{saving ? 'Saving...' : 'Save'}</button>
              <button onClick={validate} disabled={!selected} className="bg-gray-200 px-3 py-1.5  text-sm">Validate</button>
              <button onClick={analyze} disabled={!selected} className="bg-gray-200 px-3 py-1.5  text-sm">Analyze</button>
              <button onClick={runPokemonAdvisor} className="bg-[#FFCB05] text-[#202B3C] px-3 py-1.5  text-sm">Pokémon Advice</button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {slots.map((s, idx) => (
              <div key={idx} className="border  p-3 space-y-2">
                <div className="text-xs font-semibold text-gray-500">Slot {idx + 1}</div>
                <input
                  value={searchQ[idx] ?? s.name}
                  onChange={(e) => searchPokemon(idx, e.target.value)}
                  placeholder="Search Pokémon..."
                  className="pixel-input w-full text-sm"
                />
                {searchRes[idx]?.length ? (
                  <div className="border  max-h-32 overflow-auto bg-white">
                    {searchRes[idx].map((p: PokemonForm) => (
                      <button key={p.id} onClick={() => pickPokemon(idx, p)} className="block w-full text-left px-2 py-1 text-sm hover:bg-blue-50">
                        {p.name_en} <span className="text-xs text-gray-500">{p.type1}{p.type2 ? '/' + p.type2 : ''}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                {s.formId && (
                  <>
                    <div className="flex items-center gap-2 text-xs text-gray-600"><img src={pokemonImageUrl(s.dex)} alt={s.name} className="w-10 h-10 object-contain" loading="lazy" onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK_IMAGE; }} />{s.name} ({s.formId})</div>
                    <div className="flex gap-2">
                      <select value={s.abilityId ?? ''} onChange={(e) => updateSlot(idx, { abilityId: e.target.value || null })} className="pixel-input w-full text-sm">
                        <option value="">Ability</option>
                        {(abilitiesMap[s.formId] || []).map((a) => <option key={a} value={a}>{a}</option>)}
                      </select>
                      {s.abilityId && <button onClick={() => openDetail("ability", s.abilityId!)} className="pixel-btn pixel-btn-secondary text-xs">i</button>}
                    </div>
                    <div className="flex gap-2 items-center">
                      {s.itemId && <img src={itemImageUrl(s.itemId)} alt={s.itemId} className="w-8 h-8 object-contain" loading="lazy" onError={(e) => { (e.target as HTMLImageElement).src = ITEM_FALLBACK_IMAGE; }} />}
                      <select value={s.itemId ?? ''} onChange={(e) => updateSlot(idx, { itemId: e.target.value || null })} className="pixel-input w-full text-sm">
                        <option value="">Item</option>
                        {items.map((it: ItemRecord) => <option key={it.id} value={it.id}>{it.name}</option>)}
                      </select>
                      {s.itemId && <button onClick={() => openDetail("item", s.itemId!)} className="pixel-btn pixel-btn-secondary text-xs">i</button>}
                    </div>
                    {[0, 1, 2, 3].map((mi) => (
                      <div key={mi} className="flex gap-2">
                        <select value={s.moves[mi] || ''} onChange={(e) => {
                          const newMoves = [...s.moves];
                          newMoves[mi] = e.target.value;
                          updateSlot(idx, { moves: newMoves });
                        }} className="pixel-input w-full text-sm">
                          <option value="">Move {mi + 1}</option>
                          {(movesMap[s.formId] || []).map((m: MoveRecord) => <option key={m.id} value={m.id}>{m.name_en}</option>)}
                        </select>
                        {s.moves[mi] && <button onClick={() => openDetail("move", s.moves[mi])} className="pixel-btn pixel-btn-secondary text-xs">i</button>}
                      </div>
                    ))}
                    <details className="text-xs">
                      <summary className="cursor-pointer text-[#2D75BB] font-medium">SP / IV stats</summary>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {["hp","atk","def","spa","spd","spe"].map((stat) => (
                          <div key={stat} className="space-y-1">
                            <div className="font-bold uppercase">{stat}</div>
                            <input type="number" min={0} max={32} value={s.sp[stat as keyof typeof s.sp]} onChange={(e) => {
                              const v = Math.max(0, Math.min(32, Number(e.target.value) || 0));
                              updateSlot(idx, { sp: { ...s.sp, [stat as keyof typeof s.sp]: v } });
                            }} className="pixel-input w-full text-xs" placeholder="SP" />
                          </div>
                        ))}
                      </div>
                      <div className="mt-2">
                        <label className="text-xs font-bold">Nature</label>
                        <select value={s.nature} onChange={(e) => updateSlot(idx, { nature: e.target.value })} className="pixel-input w-full text-xs mt-1">
                          {NATURES.map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </div>
                      <div className="mt-2 text-xs text-gray-500">SP total: {Object.values(s.sp).reduce((a:number,b:number)=>a+b,0)} / 66</div>
                      {Object.values(s.sp).reduce((a:number,b:number)=>a+b,0) > 66 && <div className="text-xs text-red-600 font-bold">Warning: SP total exceeds 66.</div>}
                      {s.dex && baseStatsMap[s.dex] && (
                        <div className="mt-2 text-xs">
                          <div className="text-gray-500 mb-1">Base: {['hp','atk','def','spa','spd','spe'].map((st) => `${st.toUpperCase()} ${baseStatsMap[s.dex!]![st as keyof NonNullable<typeof baseStatsMap[number]>]}`).join(' / ')}</div>
                          <div className="font-bold mb-1">Final stats (Lv.50):</div>
                          <div className="grid grid-cols-3 gap-1">
                            {["hp","atk","def","spa","spd","spe"].map((stat) => {
                              const bs = baseStatsMap[s.dex!]![stat as keyof NonNullable<typeof baseStatsMap[number]>];
                              const sp = s.sp[stat as keyof typeof s.sp];
                              let mod = 1;
                              const nm = NATURE_MOD[s.nature as keyof typeof NATURE_MOD];
                              if (nm && stat !== "hp") {
                                if (nm.up === stat) mod = 1.1;
                                else if (nm.down === stat) mod = 0.9;
                              }
                              const final = stat === "hp" ? bs + 75 + sp : Math.floor((bs + 20 + sp) * mod);
                              return <div key={stat} className="flex justify-between"><span className="uppercase">{stat}</span><span>{final}</span></div>;
                            })}
                          </div>
                        </div>
                      )}
                      {s.dex && baseStatsMap[s.dex] === null && <div className="mt-2 text-xs text-gray-400">Base stats unavailable.</div>}
                    </details>
                    <div className="flex gap-2">
                      <button onClick={() => runItemAdvisor(idx)} className="text-xs text-blue-600 underline text-xs">Item advice</button>
                      <button onClick={() => runMovesetAdvisor(idx)} className="text-xs text-blue-600 underline text-xs">Moveset advice</button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {result && (
            <div className="mt-4 space-y-3">
              {result.findings ? (
                <>
                  <div className={`text-sm font-medium ${result.ok ? 'text-green-700' : 'text-red-700'}`}>
                    {result.ok ? 'Team is valid' : 'Team has issues'} — critical: {result.summary?.critical ?? 0}, warn: {result.summary?.warn ?? 0}, info: {result.summary?.info ?? 0}
                  </div>
                  {result.findings?.length ? (
                    <ul className="space-y-2">
                      {result.findings.map((f: ValidationFinding, i: number) => (
                        <li key={i} className={`border  p-3 text-xs ${f.severity === 'CRITICAL' ? 'border-red-400 bg-red-50' : f.severity === 'WARN' ? 'border-yellow-400 bg-yellow-50' : 'border-gray-400 bg-gray-50'}`}>
                          <div className="font-medium">{f.severity} · {f.code}</div>
                          <div className="text-gray-600 mt-1">{f.message}</div>
                          {f.subjectId ? <div className="text-gray-400 mt-1">subject: {f.subjectKind}/{f.subjectId}</div> : null}
                        </li>
                      ))}
                    </ul>
                  ) : <div className="text-xs text-gray-500">No findings.</div>}
                </>
              ) : result.typeCoverage ? (
                <>
                  <div className="text-sm font-medium text-[#2D75BB]">Analysis — {result.memberCount} members</div>
                  {result.summary?.length ? (
                    <ul className="text-xs text-gray-600 list-disc pl-5">
                      {result.summary.map((s: string, i: number) => <li key={i}>{s}</li>)}
                    </ul>
                  ) : null}
                  <div>
                    <div className="text-xs font-semibold mb-1">Type coverage gaps</div>
                    <div className="flex flex-wrap gap-1">
                      {(result.typeCoverage.gaps || []).length ? result.typeCoverage.gaps.map((g: string) => (
                        <span key={g} className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full">{g}</span>
                      )) : <span className="text-xs text-gray-500">None</span>}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold mb-1">Shared weaknesses (critical)</div>
                    <div className="flex flex-wrap gap-1">
                      {(result.weakness?.critical || []).length ? result.weakness.critical.map((w: string) => (
                        <span key={w} className="bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full">{w} ({result.weakness.counts[w]})</span>
                      )) : <span className="text-xs text-gray-500">None</span>}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold mb-1">Speed control</div>
                    <div className="text-xs text-gray-600">
                      Trick Room: {String(result.speedControl?.trickRoom)} · Tailwind: {String(result.speedControl?.tailwind)} · Thunder Wave: {String(result.speedControl?.thunderWave)}
                    </div>
                    {result.speedControl?.controllers?.length ? (
                      <div className="text-xs text-gray-500 mt-1">Controllers: {result.speedControl.controllers.map((c: { name: string }) => c.name).join(', ')}</div>
                    ) : null}
                  </div>
                </>
              ) : (
                <pre className="bg-gray-100 p-3 border-2 border-gray-300 text-xs overflow-auto max-h-64">{JSON.stringify(result, null, 2)}</pre>
              )}
            </div>
          )}
        </div>
      </div>

      {advisorRes && (
        <div className="pixel-panel space-y-4">
          <h3 className="pixel-heading mb-3">Advisor Results</h3>
          {advisorRes.pokemon && (
            <div>
              <h4 className="font-semibold text-sm mb-2">Pokémon Recommendations</h4>
              <ul className="space-y-2">
                {advisorRes.pokemon.map((r: AdvisorPokemonRec) => (
                  <li key={r.formId} className="border  p-3">
                    <div className="font-medium">{r.name} <span className="text-xs text-gray-500">({r.types?.join('/')})</span></div>
                    <div className="text-xs text-gray-600 mt-1">{r.reason}</div>
                    {r.evidence?.length ? <div className="text-xs text-gray-400 mt-1">{r.evidence.join(' · ')}</div> : null}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {advisorRes.items && (
            <div>
              <h4 className="font-semibold text-sm mb-2">Item Recommendations</h4>
              <ul className="space-y-2">
                {advisorRes.items.map((r: AdvisorItemRec) => (
                  <li key={r.itemId} className="border  p-3 flex justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <img src={itemImageUrl(r.itemId)} alt={r.name} className="w-8 h-8 object-contain" loading="lazy" onError={(e) => { (e.target as HTMLImageElement).src = ITEM_FALLBACK_IMAGE; }} />
                      <div>
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-gray-600 mt-1">{r.reason}</div>
                    </div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full h-fit ${r.priority === 'high' ? 'bg-red-100 text-red-700' : r.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>{r.priority}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {advisorRes.moveset && (
            <div>
              <h4 className="font-semibold text-sm mb-2">Moveset: {advisorRes.moveset.name}</h4>
              <div className="flex flex-wrap gap-2">
                {advisorRes.moveset.moves?.map((m: { moveId: string; name: string; type: string; category: string; reason: string }) => (
                  <span key={m.moveId} className="bg-blue-50 text-[#2D75BB] text-xs px-2 py-1 rounded-full" title={m.reason}>{m.name}</span>
                ))}
              </div>
              {advisorRes.moveset.evidence?.length ? <div className="text-xs text-gray-400 mt-2">{advisorRes.moveset.evidence.join(' · ')}</div> : null}
            </div>
          )}
          {advisorRes.architect && (
            <div>
              <h4 className="font-semibold text-sm mb-2">AI Architect Team</h4>
              <ul className="space-y-2">
                {advisorRes.architect.team?.map((t: AdvisorArchitectSlot) => (
                  <li key={t.slot} className="border  p-3">
                    <div className="font-medium">Slot {t.slot}: {t.name} <span className="text-xs text-gray-500">({t.types?.join('/')})</span></div>
                    <div className="text-xs text-gray-600 mt-1">{t.moves?.join(', ')}</div>
                    <div className="text-xs text-gray-400 mt-1">{t.reason}</div>
                  </li>
                ))}
              </ul>
              {advisorRes.architect.rationale?.length ? (
                <ul className="mt-2 text-xs text-gray-500 list-disc pl-5">
                  {advisorRes.architect.rationale.map((r: string, i: number) => <li key={i}>{r}</li>)}
                </ul>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  );
  {detail && (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setDetail(null)}>
      <div className="pixel-panel max-w-lg w-full mx-4 max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="pixel-heading">{detail.kind} details</h3>
          <button onClick={() => setDetail(null)} className="text-gray-500 text-lg">x</button>
        </div>
        {!detailData && <div className="text-sm">Loading...</div>}
        {detailData?.error && <div className="text-sm text-red-600">{detailData.error}</div>}
        {detailData && !detailData.error && (
          <div className="text-sm space-y-2">
            {detail.kind === 'item' && <img src={itemImageUrl(detail.id)} alt={detailData.name_en ?? detailData.name} className="w-12 h-12 object-contain" loading="lazy" onError={(e) => { (e.target as HTMLImageElement).src = ITEM_FALLBACK_IMAGE; }} />}
            <div><b>Name:</b> {detailData.name_en ?? detailData.name}</div>
            {detailData.type_id && <div><b>Type:</b> {detailData.type_id}</div>}
            {detailData.category && <div><b>Category:</b> {detailData.category}</div>}
            {detailData.power != null && <div><b>Power:</b> {detailData.power}</div>}
            {detailData.accuracy != null && <div><b>Accuracy:</b> {detailData.accuracy}</div>}
            {detailData.pp != null && <div><b>PP:</b> {detailData.pp}</div>}
            {detailData.priority != null && <div><b>Priority:</b> {detailData.priority}</div>}
            {detailData.crit_stage != null && <div><b>Crit Stage:</b> {detailData.crit_stage}</div>}
            {detailData.secondary_chance != null && <div><b>Secondary Chance:</b> {detailData.secondary_chance}%</div>}
            {detailData.target && <div><b>Target:</b> {detailData.target}</div>}
            {detailData.effect && <div><b>Effect:</b> {detailData.effect}</div>}
            {detailData.description_en && <div><b>Description:</b> {detailData.description_en}</div>}
            {detailData.competitive_note && <div className="border-t-2 border-blue-200 pt-2 mt-2"><b>Competitive note:</b> {detailData.competitive_note}</div>}
            {detail.kind === "item" && <div><b>Effect:</b> {detailData.effect ?? "—"}</div>}
          </div>
        )}
      </div>
    </div>
  )}
  </>
  );
}
