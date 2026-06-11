// Read-only base stat display shown inside the Pokémon editor.
// Each of the six stats is rendered as a labeled bar + numeric value,
// color-coded by strength so high stats are immediately recognisable.

import styles from './BaseStats.module.css'

// Maps PokéAPI stat names to the abbreviations shown in the UI
const STAT_LABELS = {
  hp:               'HP',
  attack:           'Atk',
  defense:          'Def',
  'special-attack': 'SpA',
  'special-defense':'SpD',
  speed:            'Spe',
}

// The highest base stat in any official Pokémon game (Blissey HP = 255).
// Used to normalise bar widths so 255 = full bar.
const MAX = 255

/**
 * Returns a color hex string based on the stat value:
 *   < 50  → red    (very low)
 *   < 70  → orange
 *   < 100 → yellow
 *   < 130 → lime
 *   ≥ 130 → green  (exceptional)
 */
function statColor(value) {
  if (value >= 130) return '#22c55e'
  if (value >= 100) return '#84cc16'
  if (value >= 70)  return '#eab308'
  if (value >= 50)  return '#f97316'
  return '#ef4444'
}

/**
 * Renders all six base stats as a compact bar chart.
 * `stats` is the raw pokemonData.stats array from PokéAPI:
 *   [{ base_stat: number, stat: { name: string } }, …]
 * Also shows the Base Stat Total (BST) at the bottom.
 */
export default function BaseStats({ stats }) {
  if (!stats || stats.length === 0) return null

  const total = stats.reduce((s, e) => s + e.base_stat, 0)

  return (
    <div className={styles.wrap}>
      {stats.map(({ stat, base_stat }) => {
        const label = STAT_LABELS[stat.name] || stat.name
        const pct   = Math.min(100, (base_stat / MAX) * 100) // bar width as a percentage of MAX
        const color = statColor(base_stat)

        return (
          <div key={stat.name} className={styles.row}>
            <span className={styles.label}>{label}</span>
            <div className={styles.barWrap}>
              <div className={styles.bar} style={{ width: `${pct}%`, background: color }} />
            </div>
            <span className={styles.value} style={{ color }}>{base_stat}</span>
          </div>
        )
      })}

      {/* BST total row, separated by a border */}
      <div className={styles.total}>
        <span className={styles.totalLabel}>Total</span>
        <span className={styles.totalValue}>{total}</span>
      </div>
    </div>
  )
}
