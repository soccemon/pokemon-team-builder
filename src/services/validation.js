import { MAX_TEAM_SIZE, MAX_SP_TOTAL } from '../config'

export function validateTeam(team) {
  const filled = team.filter(Boolean)
  const checks = []

  checks.push({
    id: 'full_team',
    label: 'Team has 6 Pokémon',
    pass: filled.length === MAX_TEAM_SIZE,
  })

  const speciesNames = filled.map(p => p.name)
  checks.push({
    id: 'no_dupes',
    label: 'No duplicate Pokémon',
    pass: new Set(speciesNames).size === speciesNames.length,
  })

  const itemNames = filled.map(p => p.item?.name).filter(Boolean)
  checks.push({
    id: 'no_dup_items',
    label: 'No duplicate held items',
    pass: new Set(itemNames).size === itemNames.length,
  })

  const allMovesDedupe = filled.every(p => {
    const moves = (p.moves || []).filter(Boolean)
    return new Set(moves).size === moves.length
  })
  checks.push({
    id: 'no_dup_moves',
    label: 'No Pokémon has duplicate moves',
    pass: allMovesDedupe,
  })

  const spValid = filled.every(p => {
    const evs = p.evs || {}
    const total = Object.values(evs).reduce((a, b) => a + (b || 0), 0)
    return total <= MAX_SP_TOTAL
  })
  checks.push({
    id: 'sp_valid',
    label: `All stat points are valid (≤${MAX_SP_TOTAL} total)`,
    pass: spValid,
  })

  const issueCount = checks.filter(c => !c.pass).length
  const ready = issueCount === 0

  return { checks, issueCount, ready }
}
