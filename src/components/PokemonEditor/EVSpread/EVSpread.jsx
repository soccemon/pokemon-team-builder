// Stat point allocator for a Pokémon's effort values (called "stat points" in the UI).
// TeamDex uses the Pokémon Champions system: max 66 total stat points per Pokémon,
// with no per-stat cap (unlike standard VGC's 252/stat, 510 total).
// Each stat row has an input + a colored progress bar. A global total bar at the
// bottom turns red and shows a warning when the sum exceeds MAX_SP_TOTAL.

import { useState, useEffect } from 'react'
import { MAX_SP_TOTAL } from '../../../config'
import styles from './EVSpread.module.css'

// Ordered list of stat keys and their UI labels/colors
// Colors are CSS custom properties defined in the global stylesheet
const STATS = [
  { key: 'hp',    label: 'HP',    color: 'var(--stat-hp)' },
  { key: 'atk',   label: 'Atk',   color: 'var(--stat-atk)' },
  { key: 'def',   label: 'Def',   color: 'var(--stat-def)' },
  { key: 'spatk', label: 'SpAtk', color: 'var(--stat-spatk)' },
  { key: 'spdef', label: 'SpDef', color: 'var(--stat-spdef)' },
  { key: 'spd',   label: 'Spd',   color: 'var(--stat-spd)' },
]

/**
 * Controlled numeric input for a single stat.
 * Maintains its own display string so the field can be empty while the user
 * is mid-edit (avoiding the awkward "0" that would otherwise re-appear).
 * Non-numeric characters are stripped on change; the value is clamped to
 * [0, MAX_SP_TOTAL] on blur so the parent always gets a valid number.
 *
 * `overTotal` — true when the team's total stat points exceed the limit;
 *   used to colour the input red as a visual warning.
 */
function StatInput({ value, overTotal, color, onChange }) {
  const [display, setDisplay] = useState(value === 0 ? '' : String(value))

  // Sync display value when the parent resets it (e.g. loading a saved team)
  useEffect(() => {
    setDisplay(value === 0 ? '' : String(value))
  }, [value])

  function handleChange(e) {
    const raw = e.target.value.replace(/\D/g, '') // strip non-digits
    setDisplay(raw)
    onChange(Math.min(MAX_SP_TOTAL, parseInt(raw, 10) || 0))
  }

  /** Select-all on focus so the user can overwrite the value immediately. */
  function handleFocus(e) {
    e.target.select()
  }

  /** Normalise the display value on blur (e.g. '' → 0, '999' → MAX_SP_TOTAL). */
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

/**
 * Renders all six stat rows plus a total tracker at the bottom.
 * `evs` is a plain object: `{ hp, atk, def, spatk, spdef, spd }` — all numbers.
 * `onChange` is called with the updated evs object whenever any stat changes.
 */
export default function EVSpread({ evs, onChange }) {
  const total      = Object.values(evs).reduce((a, b) => a + (b || 0), 0)
  const overTotal  = total > MAX_SP_TOTAL

  function handleChange(key, val) {
    onChange({ ...evs, [key]: val })
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.stats}>
        {STATS.map(({ key, label, color }) => {
          const val = evs[key] || 0
          const pct = (val / MAX_SP_TOTAL) * 100 // bar fill percentage

          return (
            <div key={key} className={styles.row}>
              <label className={styles.label}>{label}</label>
              <div className={styles.barWrap}>
                {/* Bar turns red when the total is over the limit */}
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

      {/* Global total — shows X / MAX_SP_TOTAL and a progress bar */}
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

      {/* Over-limit warning message */}
      {overTotal && (
        <div className={styles.warning}>
          Total stat points {total}/{MAX_SP_TOTAL} — over limit!
        </div>
      )}
    </div>
  )
}
