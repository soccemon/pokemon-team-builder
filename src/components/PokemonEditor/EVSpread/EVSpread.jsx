import { useState, useEffect } from 'react'
import { MAX_SP_TOTAL } from '../../../config'
import styles from './EVSpread.module.css'

const STATS = [
  { key: 'hp',    label: 'HP',    color: 'var(--stat-hp)' },
  { key: 'atk',   label: 'Atk',   color: 'var(--stat-atk)' },
  { key: 'def',   label: 'Def',   color: 'var(--stat-def)' },
  { key: 'spatk', label: 'SpAtk', color: 'var(--stat-spatk)' },
  { key: 'spdef', label: 'SpDef', color: 'var(--stat-spdef)' },
  { key: 'spd',   label: 'Spd',   color: 'var(--stat-spd)' },
]

function StatInput({ value, overTotal, color, onChange }) {
  const [display, setDisplay] = useState(value === 0 ? '' : String(value))

  // Keep in sync if the parent resets the value (e.g. loading a saved team)
  useEffect(() => {
    setDisplay(value === 0 ? '' : String(value))
  }, [value])

  function handleChange(e) {
    const raw = e.target.value.replace(/\D/g, '')
    setDisplay(raw)
    onChange(Math.min(MAX_SP_TOTAL, parseInt(raw, 10) || 0))
  }

  function handleFocus(e) {
    e.target.select()
  }

  function handleBlur() {
    const num = Math.min(MAX_SP_TOTAL, parseInt(display, 10) || 0)
    setDisplay(num === 0 ? '' : String(num))
    onChange(num)
  }

  const numVal = parseInt(display, 10) || 0

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      placeholder="0"
      value={display}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={`${styles.input} ${overTotal ? styles.over : ''} ${numVal > 0 ? styles.active : ''}`}
    />
  )
}

export default function EVSpread({ evs, onChange }) {
  const total = Object.values(evs).reduce((a, b) => a + (b || 0), 0)
  const overTotal = total > MAX_SP_TOTAL

  function handleChange(key, val) {
    onChange({ ...evs, [key]: val })
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.stats}>
        {STATS.map(({ key, label, color }) => {
          const val = evs[key] || 0
          const pct = (val / MAX_SP_TOTAL) * 100
          return (
            <div key={key} className={styles.row}>
              <label className={styles.label}>{label}</label>
              <div className={styles.barWrap}>
                <div
                  className={styles.bar}
                  style={{
                    width: `${Math.min(pct, 100)}%`,
                    background: overTotal ? 'var(--red)' : color,
                  }}
                />
              </div>
              <StatInput
                value={val}
                overTotal={overTotal}
                color={color}
                onChange={v => handleChange(key, v)}
              />
            </div>
          )
        })}
      </div>

      <div className={styles.total}>
        <span className={overTotal ? styles.over : ''}>
          {total} / {MAX_SP_TOTAL} stat points used
        </span>
        <div className={styles.totalBar}>
          <div
            className={styles.totalFill}
            style={{
              width: `${Math.min((total / MAX_SP_TOTAL) * 100, 100)}%`,
              background: overTotal ? 'var(--red)' : 'var(--red-light)',
            }}
          />
        </div>
      </div>

      {overTotal && (
        <div className={styles.warning}>
          Total stat points {total}/{MAX_SP_TOTAL} — over limit!
        </div>
      )}
    </div>
  )
}
