// Searchable autocomplete for a Pokémon's held item.
// Supports both selecting from the PokéAPI list AND typing a custom item name.
// Committing a custom name (Enter or blur) stores { name, url: null }; selecting
// from the dropdown stores the full { name, url } object from PokéAPI.

import { useState, useEffect, useRef } from 'react'
import { fetchAllItems, fetchItem } from '../../../services/pokeapi'
import styles from './ItemSelector.module.css'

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

export default function ItemSelector({ value, onChange }) {
  const [query, setQuery]   = useState(value?.name ? value.name.replace(/-/g, ' ') : '')
  const [items, setItems]   = useState([])
  const [open, setOpen]     = useState(false)
  const [focused, setFocused] = useState(false)
  const ref          = useRef(null)
  const didSelectRef = useRef(false) // true when a dropdown option was just picked

  useEffect(() => {
    fetchAllItems().then(setItems).catch(() => {})
  }, [])

  useEffect(() => {
    setQuery(value?.name ? value.name.replace(/-/g, ' ') : '')
  }, [value])

  useEffect(() => {
    function handler(e) {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const normalizedQuery = query.toLowerCase().replace(/-/g, ' ')
  const filtered = query.length < 2
    ? []
    : items.filter(i => i.name.replace(/-/g, ' ').includes(normalizedQuery)).slice(0, 40)

  /**
   * Commits whatever is in the input as the selected item.
   * Tries to match against the known API list first (so the url is preserved);
   * falls back to a custom { name, url: null } entry if no match found.
   */
  function commit(q) {
    const trimmed = q.trim()
    if (!trimmed) { onChange(null); return }
    const normalized = trimmed.toLowerCase().replace(/ /g, '-')
    const match = items.find(i => i.name === normalized)
    onChange(match ?? { name: trimmed, url: null })
  }

  function select(item) {
    didSelectRef.current = true
    setQuery(item.name.replace(/-/g, ' '))
    setOpen(false)
    onChange(item)
  }

  function clear(e) {
    e.preventDefault()
    didSelectRef.current = true
    setQuery('')
    setOpen(false)
    onChange(null)
  }

  function handleBlur() {
    setTimeout(() => {
      if (didSelectRef.current) { didSelectRef.current = false; return }
      commit(query)
      setOpen(false)
    }, 150)
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      didSelectRef.current = true
      commit(query)
      setOpen(false)
    } else if (e.key === 'Escape') {
      didSelectRef.current = true
      setQuery(value?.name ? value.name.replace(/-/g, ' ') : '')
      setOpen(false)
    }
  }

  return (
    <div className={styles.wrap} ref={ref}>
      <div className={styles.inputWrap}>
        <input
          className={styles.input}
          placeholder="Search or type held item…"
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => { setFocused(true); if (query.length >= 2) setOpen(true) }}
          onBlur={e => { setFocused(false); handleBlur(e) }}
          onKeyDown={handleKeyDown}
        />
        {value && (
          <button className={styles.clear} onMouseDown={clear} aria-label="Clear item">×</button>
        )}
      </div>

      {open && filtered.length > 0 && (
        <ul className={styles.dropdown}>
          {filtered.map(i => (
            <li key={i.name} className={styles.option} onMouseDown={() => select(i)}>
              {i.name.replace(/-/g, ' ')}
            </li>
          ))}
        </ul>
      )}

      {focused && query.trim() && filtered.length === 0 && (
        <p className={styles.hint}>Press Enter to save "{query.trim()}" as a custom item</p>
      )}

      <ItemDescription itemName={value?.name} />
    </div>
  )
}
