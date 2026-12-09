import type {
  TeamRecord, TeamInput, PokemonForm, ItemRecord, MoveRecord,
  ValidationResult, AnalysisResult, AdvisorPokemonRec, AdvisorItemRec,
  AdvisorMovesetRec, AdvisorArchitectResult, AiResponse,
} from './types';

const BASE = '/api';

export async function api<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const Teams = {
  list: () => api<TeamRecord[]>('/teams'),
  get: (id: string) => api<TeamRecord>(`/teams/${id}`),
  create: (body: TeamInput) => api<TeamRecord>('/teams', { method: 'POST', body: JSON.stringify(body) }),
  save: (id: string, body: TeamInput) => api<TeamRecord>(`/teams/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  validate: (id: string, lang = 'en') => api<ValidationResult>(`/teams/${id}/validate`, { method: 'POST', body: JSON.stringify({ lang }) }),
  analysis: (id: string) => api<AnalysisResult>(`/teams/${id}/analysis`),
};

export const Data = {
  pokemon: (reg: string, q = '') => api<PokemonForm[]>(`/pokemon?reg=${reg}&q=${encodeURIComponent(q)}`),
  form: (id: string) => api<PokemonForm | null>(`/forms/${id}`),
  items: (reg: string) => api<ItemRecord[]>(`/items?reg=${reg}`),
  abilities: (formId: string) => api<string[]>(`/forms/${formId}/abilities`),
  moves: (formId: string) => api<MoveRecord[]>(`/forms/${formId}/moves`),
  moveDetail: (id: string) => api<any>(`/moves/${id}`),
  abilityDetail: (id: string) => api<any>(`/abilities/${id}`),
};

export const Advisors = {
  pokemon: (body: unknown) => api<AdvisorPokemonRec[]>('/advisors/pokemon', { method: 'POST', body: JSON.stringify(body) }),
  items: (body: unknown) => api<AdvisorItemRec[]>('/advisors/items', { method: 'POST', body: JSON.stringify(body) }),
  moveset: (body: unknown) => api<AdvisorMovesetRec | null>('/advisors/moveset', { method: 'POST', body: JSON.stringify(body) }),
  architect: (body: unknown) => api<AdvisorArchitectResult>('/advisors/architect', { method: 'POST', body: JSON.stringify(body) }),
};

export const AI = {
  ask: (body: unknown) => api<AiResponse>('/ai/ask', { method: 'POST', body: JSON.stringify(body) }),
};