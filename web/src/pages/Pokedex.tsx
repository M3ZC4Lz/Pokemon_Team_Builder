import { useEffect, useState } from 'react';
import { Data } from '../lib/api';
import { pokemonImageUrl, FALLBACK_IMAGE } from '../lib/sprites';
import type { PokemonForm } from '../lib/types';

type BaseStats = { hp: number; atk: number; def: number; spa: number; spd: number; spe: number };

let baseStatsCache: Record<string, BaseStats> | null = null;
async function loadBaseStats(): Promise<Record<string, BaseStats>> {
  if (baseStatsCache) return baseStatsCache;
  try {
    const r = await fetch('/base_stats.json');
    baseStatsCache = r.ok ? await r.json() : {};
  } catch {
    baseStatsCache = {};
  }
  return baseStatsCache!;
}

export default function Pokedex() {
  const [forms, setForms] = useState<PokemonForm[]>([]);
  const [q, setQ] = useState('');
  const [reg, setReg] = useState('M-D');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PokemonForm | null>(null);
  const [baseStats, setBaseStats] = useState<Record<string, BaseStats>>({});

  useEffect(() => {
    setLoading(true);
    setError(null);
    Data.pokemon(reg, q).then(setForms).catch((e) => setError(e?.message ?? String(e))).finally(() => setLoading(false));
  }, [reg, q]);

  useEffect(() => {
    loadBaseStats().then(setBaseStats);
  }, []);

  const stats = selected ? baseStats[String(selected.species_dex_number)] : null;

  return (
    <div className="space-y-4">
      <div className="pixel-panel">
        <h2 className="pixel-heading mb-3">Pokédex</h2>
        <div className="flex gap-3 flex-wrap">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name..." className="pixel-input flex-1" />
          <select value={reg} onChange={(e) => setReg(e.target.value)} className="pixel-select">
            <option value="M-D">M-D</option>
            <option value="M-C">M-C</option>
          </select>
        </div>
      </div>
      {loading && <div className="pixel-panel text-sm">Loading...</div>}
      {error && <div className="pixel-panel text-red-700 text-sm">{error}</div>}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {forms.map((f) => (
          <button key={f.id} onClick={() => setSelected(f)} className="pixel-card p-2 text-center cursor-pointer hover:scale-105 transition">
            <img src={pokemonImageUrl(f.species_dex_number)} alt={f.name_en} className="w-20 h-20 mx-auto object-contain pixel-sprite" loading="lazy" onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK_IMAGE; }} />
            <div className="text-xs font-bold mt-1">{f.name_en}</div>
            <div className="text-[10px] text-gray-500">{f.type1}{f.type2 ? ` / ${f.type2}` : ''}</div>
          </button>
        ))}
      </div>
      {!loading && forms.length === 0 && <div className="pixel-panel text-gray-500 text-sm">No Pokémon found.</div>}

      {selected && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setSelected(null)}>
          <div className="pixel-panel max-w-md w-full mx-4 max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="pixel-heading">{selected.name_en}</h3>
              <button onClick={() => setSelected(null)} className="text-gray-500 text-lg">x</button>
            </div>
            <div className="text-sm space-y-2">
              <img src={pokemonImageUrl(selected.species_dex_number)} alt={selected.name_en} className="w-24 h-24 mx-auto object-contain pixel-sprite" onError={(e) => { (e.target as HTMLImageElement).src = FALLBACK_IMAGE; }} />
              <div><b>Dex:</b> #{selected.species_dex_number}</div>
              <div><b>Type:</b> {selected.type1}{selected.type2 ? ` / ${selected.type2}` : ''}</div>
              <div><b>Mega allowed:</b> {selected.mega_allowed ? 'Yes' : 'No'}</div>
              {stats && (
                <div className="border-t-2 border-blue-200 pt-2 mt-2">
                  <b>Base stats:</b>
                  <div className="grid grid-cols-3 gap-1 mt-1 text-xs">
                    <div>HP {stats.hp}</div>
                    <div>Atk {stats.atk}</div>
                    <div>Def {stats.def}</div>
                    <div>SpA {stats.spa}</div>
                    <div>SpD {stats.spd}</div>
                    <div>Spe {stats.spe}</div>
                  </div>
                  <div className="text-xs mt-1"><b>Total:</b> {stats.hp+stats.atk+stats.def+stats.spa+stats.spd+stats.spe}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}