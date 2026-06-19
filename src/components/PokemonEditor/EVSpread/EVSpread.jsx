// Stat point allocator for a Pokémon's effort values (called "stat points" in the UI).
// TeamDex uses the Pokémon Champions system: max 66 total stat points per Pokémon,
// with no per-stat cap (unlike standard VGC's 252/stat, 510 total).
// Each stat row has an input + a colored progress bar. A global total bar at the
// bottom turns red and shows a warning when the sum exceeds MAX_SP_TOTAL.

import { useState, useEffect } from 'react'
import { MAX_SP_TOTAL, MAX_SP_PER_STAT } from '../../../config'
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

// Maps EVSpread key → PokéAPI stat name for base stat lookup
const STAT_API_KEY = {
  hp:    'hp',
  atk:   'attack',
  def:   'defense',
  spatk: 'special-attack',
  spdef: 'special-defense',
  spd:   'speed',
}

// Nature name → which EV key is boosted (×1.1) and which is lowered (×0.9).
// Neutral natures (hardy, docile, serious, bashful, quirky) are omitted; absent = 1.0.
const NATURE_MODS = {
  lonely:  { up: 'atk',   down: 'def'   },
  brave:   { up: 'atk',   down: 'spd'   },
  adamant: { up: 'atk',   down: 'spatk' },
  naughty: { up: 'atk',   down: 'spdef' },
  bold:    { up: 'def',   down: 'atk'   },
  relaxed: { up: 'def',   down: 'spd'   },
  impish:  { up: 'def',   down: 'spatk' },
  lax:     { up: 'def',   down: 'spdef' },
  timid:   { up: 'spd',   down: 'atk'   },
  hasty:   { up: 'spd',   down: 'def'   },
  jolly:   { up: 'spd',   down: 'spatk' },
  naive:   { up: 'spd',   down: 'spdef' },
  modest:  { up: 'spatk', down: 'atk'   },
  mild:    { up: 'spatk', down: 'def'   },
  quiet:   { up: 'spatk', down: 'spd'   },
  rash:    { up: 'spatk', down: 'spdef' },
  calm:    { up: 'spdef', down: 'atk'   },
  gentle:  { up: 'spdef', down: 'def'   },
  sassy:   { up: 'spdef', down: 'spd'   },
  careful: { up: 'spdef', down: 'spatk' },
}

// Pokémon Champions stat formula at level 50, assuming 31 IVs.
// SP is added after level-scaling (not inside it) so 1 SP = exactly 1 final stat point
// before the nature modifier is applied.
function calcFinalStat(key, baseStat, sp, nature) {
  const lvBase = Math.floor((2 * baseStat + 31) * 50 / 100)
  if (key === 'hp') return lvBase + 60 + (sp || 0)

  const mods = nature ? NATURE_MODS[nature] : null
  const mod  = mods?.up === key ? 1.1 : mods?.down === key ? 0.9 : 1.0
  return Math.floor((lvBase + 5 + (sp || 0)) * mod)
}

/**
 * Controlled numeric input for a single stat.
 * Maintains its own display string so the field can be empty while the user
 * is mid-edit (avoiding the awkward "0" that would otherwise re-appear).
 * Non-numeric characters are stripped on change; the value is clamped to
 * [0, MAX_SP_PER_STAT] on blur so the parent always gets a valid number.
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
    onChange(Math.min(MAX_SP_PER_STAT, parseInt(raw, 10) || 0))
  }

  /** Select-all on focus so the user can overwrite the value immediately. */
  function handleFocus(e) {
    e.target.select()
  }

  /** Normalise the display value on blur (e.g. '' → 0, '33' → MAX_SP_PER_STAT). */
  function handleBlur() {
    const num = Math.min(MAX_SP_PER_STAT, parseInt(display, 10) || 0)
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
 * `stats` is the raw PokéAPI stats array (optional); when provided, the final
 *   calculated stat at Lv50 is shown to the right of each input.
 * `nature` is the selected nature name string (optional); used for ±10% modifiers.
 * `onChange` is called with the updated evs object whenever any stat changes.
 */
export default function EVSpread({ evs, stats, nature, onChange }) {
  const total      = Object.values(evs).reduce((a, b) => a + (b || 0), 0)
  const overTotal  = total > MAX_SP_TOTAL

  // Build a quick lookup from PokéAPI stat name → base value
  const baseStatMap = {}
  if (stats) {
    for (const entry of stats) baseStatMap[entry.stat.name] = entry.base_stat
  }

  const mods = nature ? NATURE_MODS[nature] : null

  function handleChange(key, val) {
    onChange({ ...evs, [key]: val })
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.stats}>
        {STATS.map(({ key, label, color }) => {
          const val      = evs[key] || 0
          const pct      = (val / MAX_SP_PER_STAT) * 100
          const apiKey   = STAT_API_KEY[key]
          const baseStat = baseStatMap[apiKey]
          const finalStat = baseStat != null ? calcFinalStat(key, baseStat, val, nature) : null

          const isBoosted = key !== 'hp' && mods?.up   === key
          const isLowered = key !== 'hp' && mods?.down === key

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
              {finalStat != null && (
                <span
                  className={`${styles.finalStat} ${isBoosted ? styles.boosted : ''} ${isLowered ? styles.lowered : ''}`}
                >
                  {finalStat}
                </span>
              )}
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
