-- Abilities จากหน้า Serebii Champions Pokédex (แต่ละหน้า: Abilities line + คำอธิบาย)
-- หมายเหตุ: Serebii ไม่ได้บอกว่า slot ไหนเป็น hidden → is_hidden = false ทุกแถว (ยังไม่ยืนยัน)

insert into ability (id, name_en, description_en, source_id, last_verified_at) values
  ('thick-fat',        'Thick Fat',        'Fire and Ice-type moves deal 50% damage.', 'serebii', '2026-12-04T00:00:00Z'),
  ('own-tempo',        'Own Tempo',        'Cannot be confused; blocks Intimidate.', 'serebii', '2026-12-04T00:00:00Z'),
  ('gluttony',         'Gluttony',         'Uses a berry when HP is below 50%.', 'serebii', '2026-12-04T00:00:00Z'),
  ('levitate',         'Levitate',         'Ground-type damaging moves have no effect; cannot be trapped; no Spikes damage.', 'serebii', '2026-12-04T00:00:00Z'),
  ('immunity',         'Immunity',         'Cannot be poisoned.', 'serebii', '2026-12-04T00:00:00Z'),
  ('toxic-boost',      'Toxic Boost',      'Attack increased by 50% when poisoned.', 'serebii', '2026-12-04T00:00:00Z'),
  ('shed-skin',        'Shed Skin',        '1 in 3 chance each turn of healing a status condition.', 'serebii', '2026-12-04T00:00:00Z'),
  ('infiltrator',      'Infiltrator',      'Ignores Substitute, Reflect, Light Screen and Safeguard from the opponent.', 'serebii', '2026-12-04T00:00:00Z'),
  ('color-change',     'Color Change',     'Type becomes the type of the last damaging move that hit it.', 'serebii', '2026-12-04T00:00:00Z'),
  ('protean',          'Protean',          'Becomes pure type of the move before using it; once per switch in.', 'serebii', '2026-12-04T00:00:00Z'),
  ('clear-body',       'Clear Body',       'Opponents cannot lower its stats.', 'serebii', '2026-12-04T00:00:00Z'),
  ('sturdy',           'Sturdy',           'Survives at 1 HP from full HP; immune to OHKO moves.', 'serebii', '2026-12-04T00:00:00Z'),
  ('ice-body',         'Ice Body',         'Restores 1/16 max HP while snowing.', 'serebii', '2026-12-04T00:00:00Z'),
  ('light-metal',      'Light Metal',      'Halves weight.', 'serebii', '2026-12-04T00:00:00Z'),
  ('flash-fire',       'Flash Fire',       'Absorbs Fire-type moves; own Fire moves deal 1.5x afterwards.', 'serebii', '2026-12-04T00:00:00Z'),
  ('flame-body',       'Flame Body',       '30% chance to burn attackers on contact.', 'serebii', '2026-12-04T00:00:00Z'),
  ('water-compaction', 'Water Compaction', 'Defense +2 stages each time hit by a Water-type move.', 'serebii', '2026-12-04T00:00:00Z'),
  ('slow-start',       'Slow Start',       'Attack and Speed halved for the first five turns out.', 'serebii', '2026-12-04T00:00:00Z'),
  ('justified',        'Justified',        'Attack +1 stage when hit by a Dark-type move.', 'serebii', '2026-12-04T00:00:00Z'),
  ('torrent',          'Torrent',          'Water moves +50% when HP below 1/3.', 'serebii', '2026-12-04T00:00:00Z'),
  ('battle-bond',      'Battle Bond',      'On knockout, Attack/Sp. Atk/Speed +1 stage once per battle.', 'serebii', '2026-12-04T00:00:00Z'),
  ('transistor',       'Transistor',       'Electric-type moves +30% damage.', 'serebii', '2026-12-04T00:00:00Z'),
  ('dragons-maw',      'Dragon''s Maw',    'Dragon-type moves +50% damage.', 'serebii', '2026-12-04T00:00:00Z'),
  ('unburden',         'Unburden',         'Speed doubles once the held item is consumed.', 'serebii', '2026-12-04T00:00:00Z'),
  ('poison-touch',     'Poison Touch',     '30% chance to poison on contact.', 'serebii', '2026-12-04T00:00:00Z'),
  ('prankster',        'Prankster',        'Status moves get +1 priority; fail against Dark-types.', 'serebii', '2026-12-04T00:00:00Z'),
  ('scrappy',          'Scrappy',          'Normal/Fighting moves hit Ghost-types; blocks Intimidate.', 'serebii', '2026-12-04T00:00:00Z'),
  ('tangled-feet',     'Tangled Feet',     'Evasion +1 stage while confused.', 'serebii', '2026-12-04T00:00:00Z'),
  ('costar',           'Costar',           'Copies an ally''s stat changes on entry.', 'serebii', '2026-12-04T00:00:00Z'),
  ('unaware',          'Unaware',          'Ignores the foe''s stat modifications.', 'serebii', '2026-12-04T00:00:00Z'),
  ('oblivious',        'Oblivious',         'Cannot be infatuated, Intimidated or taunted.', 'serebii', '2026-12-04T00:00:00Z'),
  ('water-veil',       'Water Veil',        'Cannot be burned.', 'serebii', '2026-12-04T00:00:00Z'),
  ('adaptability',     'Adaptability',     'STAB 1.5x → 2x.', 'serebii', '2026-12-04T00:00:00Z'),
  ('download',         'Download',         'Raises Attack or Sp. Atk based on the foe''s lower defense.', 'serebii', '2026-12-04T00:00:00Z'),
  ('analytic',         'Analytic',         '+30% power if it moves last in the turn.', 'serebii', '2026-12-04T00:00:00Z'),
  ('commander',        'Commander',        'Enters Dondozo; Dondozo cannot switch out and gains +2 to all stats.', 'serebii', '2026-12-04T00:00:00Z'),
  ('storm-drain',      'Storm Drain',      'Draws in Water-type moves; Sp. Atk +1 when hit by one.', 'serebii', '2026-12-04T00:00:00Z')
on conflict (id) do nothing;

insert into ability_version_data (ability_id, game_version_id, effect, status, source_id)
select a.id, '1.3.0', a.description_en, 'VERIFIED', 'serebii'
from ability a
where a.source_id = 'serebii'
on conflict (ability_id, game_version_id) do nothing;

-- form → ability (เรียงตามลำดับที่ Serebii แสดง)
insert into form_ability (form_id, ability_id, slot, is_hidden) values
  ('0326-01', 'thick-fat', 1, false),
  ('0326-01', 'own-tempo', 2, false),
  ('0326-01', 'gluttony', 3, false),
  ('0330-01', 'levitate', 1, false),
  ('0335-01', 'immunity', 1, false),
  ('0335-01', 'toxic-boost', 2, false),
  ('0336-01', 'shed-skin', 1, false),
  ('0336-01', 'infiltrator', 2, false),
  ('0352-01', 'color-change', 1, false),
  ('0352-01', 'protean', 2, false),
  ('0377-01', 'clear-body', 1, false),
  ('0377-01', 'sturdy', 2, false),
  ('0378-01', 'clear-body', 1, false),
  ('0378-01', 'ice-body', 2, false),
  ('0379-01', 'clear-body', 1, false),
  ('0379-01', 'light-metal', 2, false),
  ('0380-01', 'levitate', 1, false),
  ('0380-02', 'levitate', 1, false),
  ('0381-01', 'levitate', 1, false),
  ('0381-02', 'levitate', 1, false),
  ('0474-01', 'adaptability', 1, false),
  ('0474-01', 'download', 2, false),
  ('0474-01', 'analytic', 3, false),
  ('0485-01', 'flash-fire', 1, false),
  ('0485-01', 'flame-body', 2, false),
  ('0485-02', 'water-compaction', 1, false),
  ('0486-01', 'slow-start', 1, false),
  ('0615-01', 'levitate', 1, false),
  ('0638-01', 'justified', 1, false),
  ('0639-01', 'justified', 1, false),
  ('0640-01', 'justified', 1, false),
  ('0658-02', 'torrent', 1, false),
  ('0658-02', 'protean', 2, false),
  ('0658-02', 'battle-bond', 3, false),
  ('0894-01', 'transistor', 1, false),
  ('0895-01', 'dragons-maw', 1, false),
  ('0945-01', 'unburden', 1, false),
  ('0945-01', 'poison-touch', 2, false),
  ('0945-01', 'prankster', 3, false),
  ('0973-01', 'scrappy', 1, false),
  ('0973-01', 'tangled-feet', 2, false),
  ('0973-01', 'costar', 3, false),
  ('0977-01', 'unaware', 1, false),
  ('0977-01', 'oblivious', 2, false),
  ('0977-01', 'water-veil', 3, false),
  ('0978-01', 'commander', 1, false),
  ('0978-01', 'storm-drain', 2, false)
on conflict (form_id, ability_id) do nothing;

-- provenance
insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)
select 'ability', a.id, 'name_en', 'serebii', 'VERIFIED', 'หน้า Pokédex Champions: Abilities line', '2026-12-04T00:00:00Z'
from ability a where a.source_id = 'serebii'
on conflict (entity_kind, entity_id, field) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)
select 'ability', a.id, 'effect', 'serebii', 'VERIFIED', 'คำอธิบายจากหน้า Pokédex (paraphrase อังกฤษ)', '2026-12-04T00:00:00Z'
from ability a where a.source_id = 'serebii'
on conflict (entity_kind, entity_id, field) do nothing;

insert into field_provenance (entity_kind, entity_id, field, source_id, status, notes, retrieved_at)
select 'pokemon_form', f.id, 'abilities', 'serebii', 'VERIFIED',
       'Abilities line + ลำดับ slot จากหน้า Pokédex (Serebii ไม่ระบุ hidden slot)',
       '2026-12-04T00:00:00Z'
from pokemon_form f
where exists (select 1 from form_ability fa where fa.form_id = f.id)
on conflict (entity_kind, entity_id, field) do nothing;
