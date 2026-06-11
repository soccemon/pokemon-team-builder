// Pokémon type effectiveness data and calculation helpers.
// The chart encodes how effective each attacking type is against each defending type.
// Values not listed default to 1× (neutral).

/** All 18 Pokémon types in display order. */
export const TYPES = [
  'normal','fire','water','electric','grass','ice',
  'fighting','poison','ground','flying','psychic','bug',
  'rock','ghost','dragon','dark','steel','fairy'
]

/** Background colors for type badges, matching the official Pokémon game palette. */
export const TYPE_COLORS = {
  normal:   '#A8A878', fire:     '#F08030', water:    '#6890F0',
  electric: '#F8D030', grass:    '#78C850', ice:      '#98D8D8',
  fighting: '#C03028', poison:   '#A040A0', ground:   '#E0C068',
  flying:   '#A890F0', psychic:  '#F85888', bug:      '#A8B820',
  rock:     '#B8A038', ghost:    '#705898', dragon:   '#7038F8',
  dark:     '#705848', steel:    '#B8B8D0', fairy:    '#EE99AC'
}

// effectiveness[attackingType][defendingType] = damage multiplier.
// Only non-1× entries are listed; anything absent is implicitly 1×.
const chart = {
  normal:   { rock: 0.5, ghost: 0, steel: 0.5 },
  fire:     { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water:    { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass:    { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  ice:      { water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dragon: 1, dark: 2, steel: 2, fairy: 0.5 },
  poison:   { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground:   { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying:   { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic:  { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug:      { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
  rock:     { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost:    { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
  dragon:   { dragon: 2, steel: 0.5, fairy: 0 },
  dark:     { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  steel:    { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
  fairy:    { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
}

/**
 * Returns the damage multiplier for attackingType hitting a single defendingType.
 * Returns 1 for any combination not explicitly listed (neutral).
 */
export function getEffectiveness(attacking, defending) {
  return chart[attacking]?.[defending] ?? 1
}

/**
 * Calculates a full defensive type profile for a Pokémon with the given type(s).
 * For each of the 18 attacking types, multiplies the effectiveness against each
 * of the Pokémon's defending types (dual-type interactions stack multiplicatively).
 *
 * Example: Water/Ground Pokémon vs Electric → 0.5 × 0 = 0 (immune via Ground).
 *
 * Returns an object { typeName: multiplier } for all 18 attacking types.
 */
export function calcDefenseProfile(pokemonTypes) {
  const profile = {}
  for (const atkType of TYPES) {
    let mult = 1
    for (const defType of pokemonTypes) {
      mult *= getEffectiveness(atkType, defType)
    }
    profile[atkType] = mult
  }
  return profile
}

/**
 * Aggregates the defensive profiles of an entire team.
 * Returns { totals, count } where totals is the sum of each multiplier across all team members.
 * Used by the legacy average-based display; TypeDefenseChart now calls calcDefenseProfile per-Pokémon instead.
 */
export function calcTeamDefense(team) {
  const totals = {}
  TYPES.forEach(t => { totals[t] = 0 })

  let count = 0
  for (const slot of team) {
    if (!slot?.types) continue
    count++
    const profile = calcDefenseProfile(slot.types.map(t => t.type.name))
    TYPES.forEach(t => { totals[t] += profile[t] })
  }

  return { totals, count }
}
