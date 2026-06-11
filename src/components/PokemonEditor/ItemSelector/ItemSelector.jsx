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
  const [query, setQuery] = useState(value?.name || '')
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    fetchAllItems().then(setItems).catch(() => {})
  }, [])

  useEffect(() => {
    setQuery(value?.name || '')
  }, [value])

  useEffect(() => {
    function handler(e) {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const filtered = query.length < 2
    ? []
    : items.filter(i => i.name.includes(query.toLowerCase())).slice(0, 40)

  function select(item) {
    setQuery(item.name)
    setOpen(false)
    onChange(item)
  }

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

      {open && filtered.length > 0 && (
        <ul className={styles.dropdown}>
          {filtered.map(i => (
            <li key={i.name} className={styles.option} onMouseDown={() => select(i)}>
              {i.name}
            </li>
          ))}
        </ul>
      )}

      <ItemDescription itemName={value?.name} />
    </div>
  )
}
