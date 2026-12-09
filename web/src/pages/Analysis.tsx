import { useEffect, useState } from 'react';
import { Teams } from '../lib/api';

export default function Analysis() {
  const [teams, setTeams] = useState<any[]>([]);
  const [id, setId] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { Teams.list().then(setTeams).catch((e) => setError(e?.message ?? String(e))); }, []);
  async function run() {
    if (!id) return;
    setLoading(true);
    setError(null);
    setData(null);
    try { setData(await Teams.analysis(id)); }
    catch (e: any) { setError(e?.message ?? String(e)); }
    finally { setLoading(false); }
  }
  return (
    <div className="space-y-4">
      <div className="pixel-panel">
        <h2 className="pixel-heading mb-3">Team Analysis</h2>
        <div className="flex gap-3 flex-wrap">
          <select value={id} onChange={(e) => setId(e.target.value)} className="pixel-select flex-1">
            <option value="">Select team</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button onClick={run} disabled={loading} className="pixel-btn pixel-btn-primary">{loading ? 'Analyzing...' : 'Analyze'}</button>
        </div>
      </div>
      {error && <div className="pixel-panel text-red-700 text-sm">{error}</div>}
      {loading && <div className="pixel-panel text-sm">Loading analysis...</div>}
      {data && (
        <div className="pixel-panel space-y-4">
          <div className="pixel-heading">Analysis — {data.memberCount} members</div>
          {data.summary?.length ? (
            <ul className="text-sm list-disc pl-5">
              {data.summary.map((s: string, i: number) => <li key={i}>{s}</li>)}
            </ul>
          ) : null}
          <div>
            <div className="text-xs font-bold mb-1">Type coverage gaps</div>
            <div className="flex flex-wrap gap-1">
              {(data.typeCoverage?.gaps || []).length ? data.typeCoverage.gaps.map((g: string) => (
                <span key={g} className="bg-red-100 text-red-700 text-xs px-2 py-0.5 border-2 border-red-400">{g}</span>
              )) : <span className="text-xs text-gray-500">None</span>}
            </div>
          </div>
          <div>
            <div className="text-xs font-bold mb-1">Shared weaknesses (critical)</div>
            <div className="flex flex-wrap gap-1">
              {(data.weakness?.critical || []).length ? data.weakness.critical.map((w: string) => (
                <span key={w} className="bg-orange-100 text-orange-700 text-xs px-2 py-0.5 border-2 border-orange-400">{w} ({data.weakness.counts[w]})</span>
              )) : <span className="text-xs text-gray-500">None</span>}
            </div>
          </div>
          <div>
            <div className="text-xs font-bold mb-1">Speed control</div>
            <div className="text-xs text-gray-600">
              Trick Room: {String(data.speedControl?.trickRoom)} · Tailwind: {String(data.speedControl?.tailwind)} · Thunder Wave: {String(data.speedControl?.thunderWave)}
            </div>
            {data.speedControl?.controllers?.length ? (
              <div className="text-xs text-gray-500 mt-1">Controllers: {data.speedControl.controllers.map((c: any) => c.name).join(', ')}</div>
            ) : null}
          </div>
          <div>
            <div className="text-xs font-bold mb-1">Redundant types</div>
            <div className="flex flex-wrap gap-1">
              {(data.typeCoverage?.redundant || []).length ? data.typeCoverage.redundant.map((r: string) => (
                <span key={r} className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 border-2 border-blue-400">{r}</span>
              )) : <span className="text-xs text-gray-500">None</span>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}