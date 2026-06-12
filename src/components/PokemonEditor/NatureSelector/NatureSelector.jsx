// Dropdown selector for a Pokémon's nature.
// Natures affect stats by ±10%: one stat is boosted, another is lowered.
// Five natures are "neutral" (same stat up and down) and have no effect.
// Uses a custom dropdown so the trigger shows only the name while the list
// shows the full stat annotation (e.g. "Modest (SpA+, Atk-)").

import { useState, useEffect, useRef } from 'react'
import { useAsync } from '../../../hooks/usePokemon'
import { fetchNatures } from '../../../services/pokeapi'
import styles from './NatureSelector.module.css'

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

function NatureStat({ nature }) {
  if (!nature) return null
  const up   = nature.increased_stat?.name
  const down = nature.decreased_stat?.name
  if (!up && !down) return <span className={styles.neutral}>neutral</span>
  return (
    <span className={styles.statLine}>
      {up   && <span className={styles.boost}>+{STAT_LABELS[up]   || up}</span>}
      {down && <span className={styles.lower}>−{STAT_LABELS[down] || down}</span>}
    </span>
  )
}

export default function NatureSelector({ value, onChange }) {
  const { data: natures, loading } = useAsync(fetchNatures, [])
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  const selected = natures?.find(n => n.name === value)
  const displayName = value ? value.charAt(0).toUpperCase() + value.slice(1) : ''

  useEffect(() => {
    function handler(e) {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div className={styles.wrap} ref={ref}>
      <div className={styles.selectWrap}>
        <button
          type="button"
          className={`${styles.trigger} ${open ? styles.triggerOpen : ''}`}
          onClick={() => !loading && setOpen(o => !o)}
          disabled={loading}
        >
          <span>{loading ? 'Loading…' : (displayName || 'Select nature…')}</span>
          <span className={styles.arrow}>▾</span>
        </button>

        {open && (
          <ul className={styles.dropdown}>
            <li
              className={styles.option}
              onMouseDown={() => { onChange(null); setOpen(false) }}
            >
              —
            </li>
            {(natures || []).map(n => (
              <li
                key={n.name}
                className={`${styles.option} ${n.name === value ? styles.active : ''}`}
                onMouseDown={() => { onChange(n.name); setOpen(false) }}
              >
                {formatNatureOption(n)}
              </li>
            ))}
          </ul>
        )}
      </div>

      <NatureStat nature={selected} />
    </div>
  )
}
