import { useEffect, useState } from 'react';
import { Teams } from '../lib/api';
import type { TeamRecord } from '../lib/types';

export default function Dashboard() {
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setLoading(true);
    Teams.list().then(setTeams).catch((e) => setError(e?.message ?? String(e))).finally(() => setLoading(false));
  }, []);
  return (
    <div className="space-y-6">
      <div className="pixel-panel">
        <h2 className="pixel-heading mb-2">Welcome, Trainer!</h2>
        <p className="text-base">Build, analyze, and improve your Pokémon Champions teams with AI.</p>
      </div>
      {loading && <div className="pixel-panel text-sm">Loading...</div>}
      {error && <div className="pixel-panel text-red-700 text-sm">{error}</div>}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="pixel-card p-4 text-center">
          <div className="text-sm text-gray-500">Saved Teams</div>
          <div className="pixel-heading mt-1">{loading ? '…' : teams.length}</div>
        </div>
        <div className="pixel-card p-4 text-center">
          <div className="text-sm text-gray-500">Regulation</div>
          <div className="pixel-heading mt-1">M-D</div>
        </div>
        <div className="pixel-card p-4 text-center">
          <div className="text-sm text-gray-500">Format</div>
          <div className="pixel-heading mt-1">SINGLE / DOUBLE</div>
        </div>
      </div>
    </div>
  );
}