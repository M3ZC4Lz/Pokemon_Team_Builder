// Step 5 — Competitive knowledge base (RAG documents).
// These are strategic knowledge articles, not DB facts. Marked with provenance
// so the response layer can label them correctly (verified vs opinion).

import type { RagDocument } from './types';

export interface KnowledgeArticle {
  id: string;
  title: string;
  content: string;
  tags: string[];
  verified: boolean;
  sourceUrl?: string;
}

export const KNOWLEDGE_ARTICLES: KnowledgeArticle[] = [
  {
    id: 'kb-type-chart',
    title: 'Type effectiveness (Gen 6+ standard)',
    content:
      'Pokémon Champions uses the standard 18-type chart (Gen 6+). Fairy is super-effective vs Dragon; Steel resists Fairy; Ghost is immune to Normal/Fighting. Always compute coverage with the type chart, never guess.',
    tags: ['type', 'coverage', 'chart'],
    verified: true,
    sourceUrl: 'https://bulbapedia.bulbagarden.net/wiki/Type_chart',
  },
  {
    id: 'kb-type-coverage',
    title: 'Type coverage basics',
    content:
      'A team should be able to hit every type super-effectively with at least one member. Shared weaknesses (3+ members weak to the same type) are critical. Redundancy (2+ members covering the same type) is acceptable but not required.',
    tags: ['type', 'coverage', 'weakness'],
    verified: false,
  },
  {
    id: 'kb-speed-control',
    title: 'Speed control in competitive play',
    content:
      'Speed control includes Trick Room, Tailwind, Thunder Wave, Icy Wind, Electroweb, Bulldoze, Rock Tomb. A team with no speed control is at a disadvantage. Trick Room favors slow attackers; Tailwind favors fast ones. Do not run both on the same team without a plan.',
    tags: ['speed', 'trick room', 'tailwind'],
    verified: false,
  },
  {
    id: 'kb-protect-doubles',
    title: 'Protect in Double Battles',
    content:
      'In Double Battles, Protect (and Detect) is essential: most teams want 3-4 Protect users. Protect enables positioning, scouting, and stalling. Spread moves like Earthquake hit partners, so coordinate Protect with spread attackers.',
    tags: ['double', 'protect', 'spread'],
    verified: false,
  },
  {
    id: 'kb-item-clause',
    title: 'Item clause',
    content:
      'Most regulations enforce an item clause: no two Pokémon may hold the same item. Mega Stones are tied to specific Pokémon. Check regulation_item eligibility before recommending items.',
    tags: ['item', 'regulation', 'clause'],
    verified: false,
  },
  {
    id: 'kb-mega',
    title: 'Mega Evolution',
    content:
      'Mega Evolution changes typing, stats, and ability. A team may use at most one Mega Evolution per battle (Mega slot). mega_allowed is a property of the base form; verify eligibility per regulation.',
    tags: ['mega', 'evolution'],
    verified: false,
  },
  {
    id: 'kb-roles',
    title: 'Role distribution',
    content:
      'A balanced team mixes roles: sweepers, walls, tanks, pivots, support. Role classification here is heuristic (stats + moves). Verify against real usage before relying on it for high-stakes decisions.',
    tags: ['roles', 'team'],
    verified: false,
  },
];

export function knowledgeToDocuments(articles: KnowledgeArticle[] = KNOWLEDGE_ARTICLES): RagDocument[] {
  return articles.map((a) => ({
    id: a.id,
    source: 'kb:competitive',
    title: a.title,
    content: a.content,
    metadata: { tags: a.tags },
    verified: a.verified,
    sourceUrl: a.sourceUrl,
  }));
}