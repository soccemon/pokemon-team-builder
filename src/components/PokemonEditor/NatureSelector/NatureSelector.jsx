import { useEffect } from 'react'
import { useAsync } from '../../../hooks/usePokemon'
import { fetchNatures } from '../../../services/pokeapi'
import styles from './NatureSelector.module.css'

const STAT_LABELS = {
  attack: 'Atk', defense: 'Def',
  'special-attack': 'SpAtk', 'special-defense': 'SpDef', speed: 'Spd'
}

function NatureStat({ nature }) {
  if (!nature) return null
  const up = nature.increased_stat?.name
  const down = nature.decreased_stat?.name
  if (!up && !down) return <span className={styles.neutral}>neutral</span>
  return (
    <span className={styles.statLine}>
      {up && <span className={styles.boost}>+{STAT_LABELS[up] || up}</span>}
      {down && <span className={styles.lower}>−{STAT_LABELS[down] || down}</span>}
    </span>
  )
}

export default function NatureSelector({ value, onChange }) {
  const { data: natures, loading } = useAsync(fetchNatures, [])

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
          <option key={n.name} value={n.name}>{n.name}</option>
        ))}
      </select>
      <NatureStat nature={selected} />
    </div>
  )
}
