// Button-group selector for a Pokémon's ability.
// Each Pokémon has 2–3 abilities; hidden abilities are marked with an "HA" tag
// and rendered with a dashed border so they're visually distinct.
// Clicking the currently selected ability deselects it (sets it back to null).

import styles from './AbilitySelector.module.css'

/** Converts a hyphenated API name ("thick-fat") to title case ("Thick Fat"). */
function fmt(name) {
  return name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

/**
 * Renders one button per ability.
 * `abilities` comes directly from pokemonData.abilities (PokéAPI shape):
 *   [{ ability: { name, url }, is_hidden: bool, slot: number }, …]
 */
export default function AbilitySelector({ abilities, value, onChange }) {
  if (!abilities || abilities.length === 0) return null

  return (
    <div className={styles.wrap}>
      {abilities.map(({ ability, is_hidden }) => {
        const name     = ability.name
        const selected = value === name

        return (
          <button
            key={name}
            type="button"
            className={[
              styles.btn,
              selected   ? styles.selected : '',
              is_hidden  ? styles.hidden   : '',
            ].join(' ')}
            // Clicking the active ability deselects it; clicking another selects it
            onClick={() => onChange(selected ? null : name)}
            title={is_hidden ? 'Hidden Ability' : ability.name}
          >
            {fmt(name)}
            {/* "HA" label marks the hidden ability slot */}
            {is_hidden && <span className={styles.ha}>HA</span>}
          </button>
        )
      })}
    </div>
  )
}
