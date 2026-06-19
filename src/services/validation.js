// Team validation rules. Each check returns a { id, label, pass } object.
// The full result is consumed by ValidationChecklist for display and
// could be used to gate exporting if needed in the future.

import { MAX_TEAM_SIZE, MAX_SP_TOTAL, MAX_SP_PER_STAT } from '../config'

/**
 * Runs all validation checks against the current team and returns:
 *   checks     — array of { id, label, pass } for each rule
 *   issueCount — number of failing checks
 *   ready      — true only when every check passes (team is tournament-legal)
 */
export function validateTeam(team) {
  const filled = team.filter(Boolean) // only non-null slots
  const checks = []

  // Rule 1: Team must have exactly MAX_TEAM_SIZE Pokémon
  checks.push({
    id: 'full_team',
    label: 'Team has 6 Pokémon',
    pass: filled.length === MAX_TEAM_SIZE,
  })

  // Rule 2: No two slots can have the same Pokémon species
  const speciesNames = filled.map(p => p.name)
  checks.push({
    id: 'no_dupes',
    label: 'No duplicate Pokémon',
    pass: new Set(speciesNames).size === speciesNames.length,
  })

  // Rule 3: No two Pokémon can hold the same item (ignores empty item slots)
  const itemNames = filled.map(p => p.item?.name).filter(Boolean)
  checks.push({
    id: 'no_dup_items',
    label: 'No duplicate held items',
    pass: new Set(itemNames).size === itemNames.length,
  })

  // Rule 4: A single Pokémon cannot have the same move twice
  const allMovesDedupe = filled.every(p => {
    const moves = (p.moves || []).filter(Boolean)
    return new Set(moves).size === moves.length
  })
  checks.push({
    id: 'no_dup_moves',
    label: 'No Pokémon has duplicate moves',
    pass: allMovesDedupe,
  })

  // Rule 5: Every Pokémon's stat points must not exceed the global cap or the per-stat cap
  const spValid = filled.every(p => {
    const evs    = p.evs || {}
    const total  = Object.values(evs).reduce((a, b) => a + (b || 0), 0)
    const anyOver = Object.values(evs).some(v => (v || 0) > MAX_SP_PER_STAT)
    return total <= MAX_SP_TOTAL && !anyOver
  })
  checks.push({
    id: 'sp_valid',
    label: `All stat points valid (≤${MAX_SP_TOTAL} total, ≤${MAX_SP_PER_STAT} per stat)`,
    pass: spValid,
  })

  const issueCount = checks.filter(c => !c.pass).length
  const ready      = issueCount === 0

  return { checks, issueCount, ready }
}
