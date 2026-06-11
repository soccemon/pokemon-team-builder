// Type defense chart: a table with 18 attacking types as rows and each team
// member as a column. Every cell shows the damage multiplier that attacking type
// deals to that specific Pokémon (e.g. "2×" = super effective, "½×" = resisted).
// Cells are color-coded for instant scanning — red for weaknesses, green for
// resistances, blue for immunities. A W/R tally column on the right counts how
// many team members are weak to or resist each type.

import { TYPES, TYPE_COLORS, calcDefenseProfile } from '../../../services/typeChart'
import styles from './TypeDefenseChart.module.css'

/**
 * Returns the display label for a damage multiplier.
 * Returns an empty string for 1× (neutral) so those cells stay blank.
 */
function multLabel(m) {
  if (m === 0)   return '0×'
  if (m <= 0.25) return '¼×'
  if (m <= 0.5)  return '½×'
  if (m >= 4)    return '4×'
  if (m >= 2)    return '2×'
  return '' // neutral — no label needed
}

/**
 * Returns the CSS module class name used to color-code a cell.
 * Class names map to background colors defined in TypeDefenseChart.module.css.
 */
function cellMod(m) {
  if (m === 0)   return styles.immune
  if (m <= 0.25) return styles.quarterRes
  if (m <= 0.5)  return styles.halfRes
  if (m >= 4)    return styles.quadWeak
  if (m >= 2)    return styles.doubleWeak
  return styles.neutral
}

/**
 * Renders the full defense table for the current team.
 * Empty slots (null) are filtered out — only Pokémon with type data are shown.
 * If the team is entirely empty, an instructional placeholder is displayed.
 *
 * Implementation notes:
 *  - calcDefenseProfile() is called per Pokémon (not the averaged calcTeamDefense())
 *    so each cell reflects that individual's actual type interactions.
 *  - Row striping is applied only to .typeCell and .tallyCell (not .cell) to avoid
 *    a CSS specificity conflict where the striping rule would override color classes.
 */
export default function TypeDefenseChart({ team }) {
  const filled = team.filter(p => p?.types?.length)

  if (filled.length === 0) {
    return <p className={styles.empty}>Add Pokémon to see type coverage.</p>
  }

  // Pre-compute each Pokémon's full 18-type defense profile once
  const profiles = filled.map(p =>
    calcDefenseProfile(p.types.map(t => t.type.name))
  )

  return (
    <div className={styles.outer}>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {/* First column header: "Attacking" label for the type rows */}
              <th className={styles.typeHead}>Attacking</th>
              {/* One column per team member with sprite + short name */}
              {filled.map((p, i) => (
                <th key={i} className={styles.pkmnHead}>
                  {p.sprites?.front_default
                    ? <img src={p.sprites.front_default} alt={p.name} className={styles.sprite} />
                    : <div className={styles.spritePh} />
                  }
                  {/* Show only the base species name (before the first dash) to save space */}
                  <span className={styles.pkmnName}>{p.name.split('-')[0]}</span>
                </th>
              ))}
              <th className={styles.tallyHead}>W / R</th>
            </tr>
          </thead>
          <tbody>
            {TYPES.map(atkType => {
              // Collect each team member's multiplier for this attacking type
              const mults = profiles.map(pr => pr[atkType])
              const weakCount   = mults.filter(m => m >= 2).length         // 2× or 4×
              const resistCount = mults.filter(m => m > 0 && m <= 0.5).length // ½× or ¼×

              return (
                <tr key={atkType} className={styles.row}>
                  {/* Type label with colored badge */}
                  <td className={styles.typeCell}>
                    <span
                      className={styles.typeBadge}
                      style={{ background: TYPE_COLORS[atkType] }}
                    >
                      {atkType}
                    </span>
                  </td>
                  {/* One cell per team member, color-coded by multiplier */}
                  {mults.map((m, i) => (
                    <td key={i} className={`${styles.cell} ${cellMod(m)}`}>
                      {multLabel(m)}
                    </td>
                  ))}
                  {/* W/R tally: count of weaknesses and resistances across the team */}
                  <td className={styles.tallyCell}>
                    {weakCount > 0 &&
                      <span className={styles.tallyWeak}>{weakCount}W</span>
                    }
                    {resistCount > 0 &&
                      <span className={styles.tallyRes}>{resistCount}R</span>
                    }
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Legend explaining the color coding at the bottom of the chart */}
      <div className={styles.legend}>
        <span className={`${styles.chip} ${styles.quadWeak}`}>4×</span>quad weak
        <span className={`${styles.chip} ${styles.doubleWeak}`}>2×</span>weak
        <span className={`${styles.chip} ${styles.halfRes}`}>½×</span>resist
        <span className={`${styles.chip} ${styles.quarterRes}`}>¼×</span>strong resist
        <span className={`${styles.chip} ${styles.immune}`}>0×</span>immune
      </div>
    </div>
  )
}
