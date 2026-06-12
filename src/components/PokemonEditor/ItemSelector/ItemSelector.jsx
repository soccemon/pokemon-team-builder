// Searchable autocomplete for a Pokémon's held item.
// The full item list (~2000 items) is fetched once on mount and filtered
// client-side. Typing fewer than 2 characters shows no suggestions to avoid
// an overwhelming list. Selecting an item also fetches its English flavor text
// description, displayed below the input as context.

import { useState, useEffect, useRef } from 'react'
import { fetchAllItems, fetchItem } from '../../../services/pokeapi'
import styles from './ItemSelector.module.css'

/**
 * Fetches and displays the English flavor text for the currently selected item.
 * The API returns entries across multiple games; we take the first English one.
 * Replaces form-feed (\f) characters that appear in raw PokéAPI text.
 */
function ItemDescription({ itemName }) {
  const [desc, setDesc] = useState(null)

  useEffect(() => {
    if (!itemName) { setDesc(null); return }
    let cancelled = false
    fetchItem(itemName)
      .then(d => {
        if (!cancelled) {
          const entry = d.flavor_text_entries?.find(e => e.language.name === 'en')
          setDesc(entry?.text?.replace(/\f/g, ' ') || null)
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [itemName])

  if (!desc) return null
  return <p className={styles.desc}>{desc}</p>
}

/**
 * Renders a search input with a dropdown list of matching items.
 * `value` is an item object `{ name, url }` (or null) — the same shape
 * returned by fetchAllItems() and stored in the team's lean data.
 *
 * Key behaviours:
 *  - Dropdown only opens when query length ≥ 2 (avoids showing all 2000 items)
 *  - Clicking outside closes the dropdown (mousedown handler on document)
 *  - Clear button resets both the input and the stored value
 */
export default function ItemSelector({ value, onChange }) {
  const [query, setQuery] = useState(value?.name ? value.name.replace(/-/g, ' ') : '')
  const [items, setItems] = useState([])  // full item list from PokéAPI
  const [open, setOpen]   = useState(false)
  const ref = useRef(null) // wraps the whole component for outside-click detection

  // Load the complete item list once on mount
  useEffect(() => {
    fetchAllItems().then(setItems).catch(() => {})
  }, [])

  // Keep input text in sync if the parent loads a saved team
  useEffect(() => {
    setQuery(value?.name ? value.name.replace(/-/g, ' ') : '')
  }, [value])

  // Close the dropdown when the user clicks outside the component
  useEffect(() => {
    function handler(e) {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Normalize dashes to spaces so "choice scarf" matches "choice-scarf"
  const normalizedQuery = query.toLowerCase().replace(/-/g, ' ')
  const filtered = query.length < 2
    ? []
    : items.filter(i => i.name.replace(/-/g, ' ').includes(normalizedQuery)).slice(0, 40)

  /** Confirms selection, closing the dropdown and notifying the parent. */
  function select(item) {
    setQuery(item.name.replace(/-/g, ' '))
    setOpen(false)
    onChange(item)
  }

  /** Resets the item selection completely. */
  function clear() {
    setQuery('')
    onChange(null)
  }

  return (
    <div className={styles.wrap} ref={ref}>
      <div className={styles.inputWrap}>
        <input
          className={styles.input}
          placeholder="Search held item…"
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
        />
        {value && (
          <button className={styles.clear} onClick={clear} aria-label="Clear item">×</button>
        )}
      </div>

      {/* Dropdown appears only when open and there are matching results */}
      {open && filtered.length > 0 && (
        <ul className={styles.dropdown}>
          {filtered.map(i => (
            // onMouseDown fires before onBlur, ensuring the selection registers
            <li key={i.name} className={styles.option} onMouseDown={() => select(i)}>
              {i.name.replace(/-/g, ' ')}
            </li>
          ))}
        </ul>
      )}

      {/* English flavor text for the selected item */}
      <ItemDescription itemName={value?.name} />
    </div>
  )
}
