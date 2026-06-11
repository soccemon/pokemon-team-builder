import styles from './AbilitySelector.module.css'

function fmt(name) {
  return name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export default function AbilitySelector({ abilities, value, onChange }) {
  if (!abilities || abilities.length === 0) return null

  return (
    <div className={styles.wrap}>
      {abilities.map(({ ability, is_hidden }) => {
        const name = ability.name
        const selected = value === name
        return (
          <button
            key={name}
            type="button"
            className={`${styles.btn} ${selected ? styles.selected : ''} ${is_hidden ? styles.hidden : ''}`}
            onClick={() => onChange(selected ? null : name)}
            title={is_hidden ? 'Hidden Ability' : ability.name}
          >
            {fmt(name)}
            {is_hidden && <span className={styles.ha}>HA</span>}
          </button>
        )
      })}
    </div>
  )
}
