import { analyzeSingle } from './single';
import { analyzeDouble } from './double';
import type { Team, AnalysisResult } from './types';

export { analyzeSingle } from './single';
export { analyzeDouble } from './double';
export { analyzeTeamById } from './db-bridge';
export type { Team, Member, Move, Stats, AnalysisResult } from './types';
export { typeEffectiveness, effectiveness, ALL_TYPES } from './type-chart';

export function analyze(team: Team): AnalysisResult {
  const fmt = String(team.format ?? '').toLowerCase();
  if (fmt === 'double' || fmt === 'vgc') {
    return analyzeDouble(team);
  }
  return analyzeSingle(team);
}
