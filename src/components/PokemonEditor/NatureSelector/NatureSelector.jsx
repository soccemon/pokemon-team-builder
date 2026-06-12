// Dropdown selector for a Pokémon's nature.
// Natures affect stats by ±10%: one stat is boosted, another is lowered.
// Five natures are "neutral" (same stat up and down) and have no effect.
// The component fetches the full nature list from PokéAPI once and shows a
// small "+Atk / −Def" annotation for whichever nature is currently selected.

import { useAsync } from '../../../hooks/usePokemon'
import { fetchNatures } from '../../../services/pokeapi'
import styles from './NatureSelector.module.css'

// Maps PokéAPI stat names to the short labels shown in the annotation
const STAT_LABELS = {
  attack: 'Atk', defense: 'Def',
  'special-attack': 'SpA', 'special-defense': 'SpD', speed: 'Spe'
}

function formatNatureOption(n) {
  const up   = n.increased_stat?.name
  const down = n.decreased_stat?.name
  const name = n.name.charAt(0).toUpperCase() + n.name.slice(1)
  if (!up || !down || up === down) return name
  return `${name} (${STAT_LABELS[up] || up}+, ${STAT_LABELS[down] || down}-)`
}

/**
 * Renders the boost/penalty annotation for the selected nature.
 * Returns null for neutral natures (increased_stat === decreased_stat).
 */
function NatureStat({ nature }) {
  if (!nature) return null
  const up   = nature.increased_stat?.name
  const down = nature.decreased_stat?.name
  // Neutral natures have matching up/down stats — no visible effect
  if (!up && !down) return <span className={styles.neutral}>neutral</span>
  return (
    <span className={styles.statLine}>
      {up   && <span className={styles.boost}>+{STAT_LABELS[up]   || up}</span>}
      {down && <span className={styles.lower}>−{STAT_LABELS[down] || down}</span>}
    </span>
  )
}

/**
 * Renders a <select> populated with all 25 natures from PokéAPI.
 * Shows a loading-disabled state while the nature list is being fetched.
 * Selecting "" (the placeholder) calls onChange(null) to deselect.
 */
export default function NatureSelector({ value, onChange }) {
  // useAsync fetches once and caches; fetchNatures result never changes
  const { data: natures, loading } = useAsync(fetchNatures, [])

  // Find the full nature object so we can display its stat annotation
  const selected = natures?.find(n => n.name === value)

  return (
    <div className={styles.wrap}>
      <select
        className={styles.select}
        value={value || ''}
        onChange={e => onChange(e.target.value || null)}
        disabled={loading}
      >
        <option value="">Select nature…</option>
        {(natures || []).map(n => (
          <option key={n.name} value={n.name}>{formatNatureOption(n)}</option>
        ))}
      </select>
      {/* Show stat annotation below the dropdown once a nature is chosen */}
      <NatureStat nature={selected} />
    </div>
  )
}
