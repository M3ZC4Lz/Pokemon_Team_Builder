# EV / IV / Stat Points Mechanics (Pokémon Champions)

## IV (Individual Values)
- Range: 0-31 per stat.
- In Champions, stats are calculated as if IV = 31 for every stat (fixed; not adjustable).
- The player cannot change IVs; only Stat Points (SP) are adjustable.
- Label: CONFIRMED (Bulbapedia Pokémon Champions reference).

## Stat Points (SP) — Champions replacement for EVs
- Range: 0-32 per stat.
- Total limit: 66 across all six stats.
- Each SP contributes to the stat at level 50.
- Replaces traditional EV system (0-252 per stat, 510 total).

## Traditional EV (reference only; not used in Champions)
- Range: 0-252 per stat, 510 total.
- 4 EV = +1 stat at level 50.
- Champions uses SP instead; do not apply EV limits to Champions.

## Stat calculation (level 50) — VERIFIED
Source: Bulbapedia Pokémon Champions reference + community (yakkun). IVs are fixed at 31; SP are the only adjustable values.
- HP: Base HP + 75 + HP SP
- Attack/Defense/SpAtk/SpDef/Speed: floor((Base stat + 20 + SP) * natureModifier)
  natureModifier = 1.1 (raised stat), 0.9 (lowered stat), 1.0 (unchanged). HP is not nature-modified.
- 1 SP = +1 before the nature modifier; final displayed value may round to +0/+1/+2 after the modifier.
- Max 32 SP per stat, 66 total. Training cost: 2 VP per SP (Serebii).

## Nature modifier
- +10% to one stat, -10% to another (or neutral).
- HP is never affected by Nature.

## Speed benchmarks
- Outspeed key threats; common benchmark is 100+ base Speed with Jolly/Timid + max SP.
- Trick Room reverses Speed order.

## Defensive benchmarks
- Survive specific hits; invest in HP/Def/SpD SP.

## Offensive benchmarks
- OHKO/2HKO targets; invest in Atk/SpA + Speed.

## Notes
- IVs are fixed at 31; only SP is adjustable by the player.
- Hidden Power is NOT AVAILABLE in Champions (CONFIRMED: Bulbapedia availability list, op.gg, Serebii usable moves list).