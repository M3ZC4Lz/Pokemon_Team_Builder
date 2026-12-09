import { useEffect, useState } from 'react';
import { Teams } from '../lib/api';
import type { TeamRecord } from '../lib/types';

export default function SavedTeams() {
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setLoading(true);
    Teams.list().then(setTeams).catch((e) => setError(e?.message ?? String(e))).finally(() => setLoading(false));
  }, []);
  return (
    <div className="pixel-panel">
      <h2 className="pixel-heading mb-4">Saved Teams</h2>
      {loading && <div className="text-sm">Loading...</div>}
      {error && <div className="text-red-700 text-sm">{error}</div>}
      <ul className="divide-y divide-blue-200">
        {teams.map((t) => (
          <li key={t.id} className="py-3 flex justify-between items-center">
            <span className="font-bold">{t.name}</span>
            <span className="text-xs text-gray-500">{t.formatId} · {t.regulationId}</span>
          </li>
        ))}
        {!loading && teams.length === 0 && <li className="text-gray-500 text-sm">No saved teams yet.</li>}
      </ul>
    </div>
  );
}