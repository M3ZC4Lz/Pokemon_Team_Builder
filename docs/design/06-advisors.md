# Step 6 — AI Features (service layer)

## Modules
- `src/advisors/`: `types.ts`, `db.ts`, `pokemon.ts`, `item.ts`, `ability.ts`, `moveset.ts`, `architect.ts`, `index.ts`.
- `AdvisorService` facade with methods: `pokemon`, `items`, `abilities`, `moveset`, `architect`.

## Features
- Pokémon Advisor: recommends eligible forms that close type-coverage gaps; filters by desired type.
- Item Advisor: lists eligible held items in regulation; flags duplicates (item clause); heuristic role tags.
- Ability Advisor: lists a form's available abilities with effect text.
- Moveset Advisor: recommends up to 4 moves (STAB, coverage, utility, filler) from the form's learnset.
- Team Architect: builds a 6-member team from must-have + style, filling gaps and avoiding duplicate species.

## Provenance
- All candidates come from DB (regulation-eligible). No invented entities.
- Confidence is `proposed`/`opinion` since DB data is PROPOSED.
- LLM optional: advisors are deterministic; LLM can explain later.

## Gate
- `bun scripts/test-advisors.ts` (16 checks).