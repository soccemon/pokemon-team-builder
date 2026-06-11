import { TYPES, TYPE_COLORS, calcTeamDefense } from '../../../services/typeChart'
import styles from './TypeDefenseChart.module.css'

const TYPE_ABBR = {
  normal: 'NOR', fire: 'FIR', water: 'WAT', electric: 'ELC',
  grass: 'GRS', ice: 'ICE', fighting: 'FGT', poison: 'PSN',
  ground: 'GRD', flying: 'FLY', psychic: 'PSY', bug: 'BUG',
  rock: 'RCK', ghost: 'GHO', dragon: 'DRG', dark: 'DRK',
  steel: 'STL', fairy: 'FAI',
}

function cellClass(val, count) {
  if (count === 0) return styles.neutral
  const avg = val / count
  if (avg === 0) return styles.immune
  if (avg < 1) return styles.resist
  if (avg === 1) return styles.neutral
  if (avg <= 2) return styles.weak
  return styles.superWeak
}

export default function TypeDefenseChart({ team }) {
  const { totals, count } = calcTeamDefense(team)

  return (
    <div className={styles.wrap}>
      <div className={styles.grid}>
        {TYPES.map(type => {
          const val = totals[type]
          const cls = cellClass(val, count)
          const avg = count > 0 ? val / count : 1

          let displayVal = '1×'
          if (count === 0) displayVal = '—'
          else if (avg === 0) displayVal = '0×'
          else if (avg <= 0.25) displayVal = '¼×'
          else if (avg <= 0.5) displayVal = '½×'
          else if (avg >= 4) displayVal = '4×'
          else if (avg >= 2) displayVal = '2×'
          else displayVal = '1×'

          return (
            <div key={type} className={`${styles.cell} ${cls}`} title={`${type}: ${displayVal}`}>
              <div
                className={styles.typeTag}
                style={{ background: TYPE_COLORS[type] }}
              >
                {TYPE_ABBR[type] || type.slice(0, 3).toUpperCase()}
              </div>
              <div className={styles.val}>{displayVal}</div>
            </div>
          )
        })}
      </div>

      <div className={styles.legend}>
        <span className={`${styles.dot} ${styles.superWeak}`} />4× weak
        <span className={`${styles.dot} ${styles.weak}`} />2× weak
        <span className={`${styles.dot} ${styles.neutral}`} />neutral
        <span className={`${styles.dot} ${styles.resist}`} />resistant
        <span className={`${styles.dot} ${styles.immune}`} />immune
      </div>
    </div>
  )
}
