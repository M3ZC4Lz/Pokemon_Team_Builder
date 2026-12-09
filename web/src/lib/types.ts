export interface TeamRecord {
  id: string;
  name: string;
  formatId: string | null;
  regulationId: string | null;
  notes: string | null;
  isCompetition: boolean;
  createdAt: string;
  updatedAt: string;
  slots: SlotRecord[];
}

export interface SlotRecord {
  slot: number;
  formId: string;
  abilityId: string | null;
  itemId: string | null;
  statAlignmentId: string | null;
  megaFormId: string | null;
  sp: {
    hp: number; atk: number; def: number; spa: number; spd: number; spe: number;
  };
  moves: string[];
}

export interface SlotInput {
  slot?: number;
  formId: string;
  abilityId?: string | null;
  itemId?: string | null;
  statAlignmentId?: string | null;
  megaFormId?: string | null;
  sp?: Partial<SlotRecord['sp']>;
  moves?: string[];
}

export interface TeamInput {
  name: string;
  formatId?: string | null;
  regulationId?: string | null;
  notes?: string | null;
  slots?: SlotInput[];
}

export interface PokemonForm {
  id: string;
  name_en: string;
  type1: string;
  type2: string | null;
  species_dex_number: number;
  mega_allowed: boolean;
}

export interface ItemRecord {
  id: string;
  name: string;
  category: string | null;
  effect: string | null;
}

export interface MoveRecord {
  id: string;
  name_en: string;
  type_id: string;
  category: string;
  power: number | null;
}

export interface ValidationFinding {
  severity: 'CRITICAL' | 'WARN' | 'INFO';
  code: string;
  subjectKind: string;
  subjectId: string | null;
  field: string | null;
  detail: Record<string, unknown>;
  message: string;
}

export interface ValidationResult {
  teamId: string;
  ok: boolean;
  findings: ValidationFinding[];
  badges: any[];
  summary: { critical: number; warn: number; info: number };
}

export interface AnalysisResult {
  memberCount: number;
  typeCoverage: { offensive: Record<string, number>; gaps: string[]; redundant: string[] };
  weakness: { counts: Record<string, number>; critical: string[]; warning: string[] };
  defensive: { resists: Record<string, number>; immunities: Record<string, number> };
  speedControl: { controllers: { name: string; moves: string[] }[]; tiers: { fast: string[]; mid: string[]; slow: string[] }; trickRoom: boolean; tailwind: boolean; thunderWave: boolean };
  roles: { roles: Record<string, string[]>; counts: Record<string, number> };
  summary: string[];
}

export interface AdvisorPokemonRec {
  formId: string;
  name: string;
  types: string[];
  reason: string;
  evidence: string[];
  priority: 'high' | 'medium' | 'low';
  confidence: string;
}

export interface AdvisorItemRec {
  itemId: string;
  name: string;
  reason: string;
  evidence: string[];
  priority: 'high' | 'medium' | 'low';
  confidence: string;
}

export interface AdvisorMovesetRec {
  formId: string;
  name: string;
  moves: { moveId: string; name: string; type: string; category: string; reason: string }[];
  reason: string;
  evidence: string[];
}

export interface AdvisorArchitectSlot {
  slot: number;
  formId: string;
  name: string;
  types: string[];
  role: string;
  ability: string | null;
  item: string | null;
  moves: string[];
  reason: string;
}

export interface AdvisorArchitectResult {
  format: 'single' | 'double';
  regulationId: string | null;
  team: AdvisorArchitectSlot[];
  rationale: string[];
  confidence: string;
}

export interface AiResponse {
  language: string;
  query: string;
  verifiedFacts: string[];
  recommendations: { id: string; kind: string; subject: string; reason: string; evidence: string[]; priority: string; confidence: string }[];
  strategicOpinions: string[];
  unverified: string[];
  analysisSummary?: string[];
  llmExplanation: string | null;
  sources: string[];
  metadata: { provider?: string; model?: string; retrieved: number; hasTeam: boolean };
}