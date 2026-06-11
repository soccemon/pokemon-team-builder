import styles from './BaseStats.module.css'

const STAT_LABELS = {
  hp: 'HP',
  attack: 'Atk',
  defense: 'Def',
  'special-attack': 'SpA',
  'special-defense': 'SpD',
  speed: 'Spe',
}

const MAX = 255

function statColor(value) {
  if (value >= 130) return '#22c55e'
  if (value >= 100) return '#84cc16'
  if (value >= 70)  return '#eab308'
  if (value >= 50)  return '#f97316'
  return '#ef4444'
}

export default function BaseStats({ stats }) {
  if (!stats || stats.length === 0) return null

  const total = stats.reduce((s, e) => s + e.base_stat, 0)

  return (
    <div className={styles.wrap}>
      {stats.map(({ stat, base_stat }) => {
        const label = STAT_LABELS[stat.name] || stat.name
        const pct = Math.min(100, (base_stat / MAX) * 100)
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
      <div className={styles.total}>
        <span className={styles.totalLabel}>Total</span>
        <span className={styles.totalValue}>{total}</span>
      </div>
    </div>
  )
}
